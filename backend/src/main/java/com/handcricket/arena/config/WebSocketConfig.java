package com.handcricket.arena.config;

import com.handcricket.arena.repository.MatchRepository;
import com.handcricket.arena.security.CustomUserDetailsService;
import com.handcricket.arena.security.JwtTokenProvider;
import com.handcricket.arena.security.UserPrincipal;
import com.handcricket.arena.service.OnlinePresenceService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.security.Principal;
import java.util.Arrays;
import java.util.Map;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private static final Logger log = LoggerFactory.getLogger(WebSocketConfig.class);
    public static final String GUEST_TOKEN_ATTR = "guestToken";

    @Value("${app.cors.allowed-origins:http://localhost:4000,http://localhost:5173,http://localhost:3000,http://127.0.0.1:4000,http://127.0.0.1:5173,https://*.vercel.app}")
    private String allowedOrigins;

    private final JwtTokenProvider jwtTokenProvider;
    private final CustomUserDetailsService customUserDetailsService;
    private final OnlinePresenceService onlinePresenceService;
    private final MatchRepository matchRepository;

    public WebSocketConfig(
            JwtTokenProvider jwtTokenProvider,
            CustomUserDetailsService customUserDetailsService,
            OnlinePresenceService onlinePresenceService,
            MatchRepository matchRepository
    ) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.customUserDetailsService = customUserDetailsService;
        this.onlinePresenceService = onlinePresenceService;
        this.matchRepository = matchRepository;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);

        registry.addEndpoint("/ws").setAllowedOriginPatterns(origins);
        registry.addEndpoint("/ws-sockjs").setAllowedOriginPatterns(origins).withSockJS();
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor == null) return message;

                StompCommand command = accessor.getCommand();
                if (StompCommand.CONNECT.equals(command)) {
                    String authHeader = accessor.getFirstNativeHeader("Authorization");
                    if (StringUtils.hasText(authHeader) && authHeader.startsWith("Bearer ")) {
                        String jwt = authHeader.substring(7);
                        try {
                            if (jwtTokenProvider.validateToken(jwt)) {
                                Long userId = jwtTokenProvider.getUserIdFromJwt(jwt);
                                UserDetails userDetails = userId != null
                                        ? customUserDetailsService.loadUserById(userId)
                                        : customUserDetailsService.loadUserByUsername(jwtTokenProvider.getUsernameFromJwt(jwt));
                                UsernamePasswordAuthenticationToken auth =
                                        new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
                                accessor.setUser(auth);
                                if (userDetails instanceof UserPrincipal up) {
                                    onlinePresenceService.markConnected(up.getId());
                                }
                            }
                        } catch (Exception ex) {
                            log.warn("STOMP JWT authentication failed: {}", ex.getMessage());
                        }
                    }

                    String guestId = accessor.getFirstNativeHeader("X-Guest-Id");
                    Map<String, Object> sessionAttrs = accessor.getSessionAttributes();
                    if (StringUtils.hasText(guestId) && sessionAttrs != null) {
                        sessionAttrs.put(GUEST_TOKEN_ATTR, guestId.trim());
                    }
                } else if (StompCommand.DISCONNECT.equals(command)) {
                    Long userId = extractUserId(accessor.getUser());
                    if (userId != null) {
                        onlinePresenceService.markDisconnected(userId);
                    }
                } else if (StompCommand.SUBSCRIBE.equals(command)) {
                    String dest = accessor.getDestination();
                    if (dest != null && (dest.startsWith("/topic/chat/") || dest.startsWith("/topic/voice/"))) {
                        String roomCode = dest.substring(dest.lastIndexOf('/') + 1).trim().toUpperCase();
                        Long userId = extractUserId(accessor.getUser());
                        String guestToken = null;
                        if (accessor.getSessionAttributes() != null) {
                            Object g = accessor.getSessionAttributes().get(GUEST_TOKEN_ATTR);
                            if (g instanceof String s && !s.isBlank()) guestToken = s.trim();
                        }
                        if (!isParticipant(roomCode, userId, guestToken)) {
                            log.warn("Blocked unauthorized STOMP subscribe to {} (userId={})", dest, userId);
                            throw new MessagingException("Not authorized to subscribe to room " + roomCode);
                        }
                    }
                }
                return message;
            }
        });
    }

    private Long extractUserId(Principal principal) {
        if (principal instanceof Authentication auth && auth.getPrincipal() instanceof UserPrincipal up) {
            return up.getId();
        }
        return null;
    }

    private boolean isParticipant(String roomCode, Long userId, String guestToken) {
        try {
            return matchRepository.findByRoomCodeWithPlayers(roomCode).map(match ->
                    match.getPlayers().stream().anyMatch(p ->
                            (userId != null && p.getUser() != null && userId.equals(p.getUser().getId()))
                                    || (userId == null && guestToken != null && guestToken.equals(p.getGuestToken()))
                    )
            ).orElse(false);
        } catch (Exception ex) {
            log.warn("Participant check failed for room {}: {}", roomCode, ex.getMessage());
            return false;
        }
    }
}
