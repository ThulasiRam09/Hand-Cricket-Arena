package com.handcricket.arena.config;

import com.handcricket.arena.security.CustomUserDetailsService;
import com.handcricket.arena.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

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

    public WebSocketConfig(JwtTokenProvider jwtTokenProvider, CustomUserDetailsService customUserDetailsService) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.customUserDetailsService = customUserDetailsService;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Destination prefixes for outgoing broadcasts and point-to-point queues
        registry.enableSimpleBroker("/topic", "/queue");
        // Prefix for incoming messages mapped to @MessageMapping controllers
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);

        // Native WebSocket STOMP endpoint (used by @stomp/stompjs brokerURL)
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns(origins);

        // SockJS fallback endpoint on separate path to avoid colliding with native /ws upgrades
        registry.addEndpoint("/ws-sockjs")
                .setAllowedOriginPatterns(origins)
                .withSockJS();
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
                    // 1. Authenticate registered users via JWT Bearer token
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
                                log.debug("STOMP authenticated user: {}", userDetails.getUsername());
                            }
                        } catch (Exception ex) {
                            log.warn("STOMP JWT authentication failed: {}", ex.getMessage());
                        }
                    }

                    // 2. Store guest device token in WebSocket session attributes for guest multiplayer
                    String guestId = accessor.getFirstNativeHeader("X-Guest-Id");
                    Map<String, Object> sessionAttrs = accessor.getSessionAttributes();
                    if (StringUtils.hasText(guestId) && sessionAttrs != null) {
                        sessionAttrs.put(GUEST_TOKEN_ATTR, guestId.trim());
                    }
                }
                return message;
            }
        });
    }
}
