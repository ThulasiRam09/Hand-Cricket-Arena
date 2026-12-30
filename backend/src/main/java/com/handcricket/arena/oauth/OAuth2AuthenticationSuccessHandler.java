package com.handcricket.arena.oauth;

import com.handcricket.arena.email.EmailTemplateBuilder;
import com.handcricket.arena.email.TransactionalEmailService;
import com.handcricket.arena.entity.OAuthAccount;
import com.handcricket.arena.entity.PlayerStatistics;
import com.handcricket.arena.entity.Role;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.repository.OAuthAccountRepository;
import com.handcricket.arena.repository.PlayerStatisticsRepository;
import com.handcricket.arena.repository.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Component
public class OAuth2AuthenticationSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final UserRepository userRepository;
    private final OAuthAccountRepository oauthAccountRepository;
    private final PlayerStatisticsRepository statsRepository;
    private final OAuthExchangeStore exchangeStore;
    private final PasswordEncoder passwordEncoder;
    private final TransactionalEmailService emailService;
    private final EmailTemplateBuilder templates;

    @Value("${app.frontend.url:http://localhost:4000}")
    private String frontendUrl;

    public OAuth2AuthenticationSuccessHandler(
            UserRepository userRepository,
            OAuthAccountRepository oauthAccountRepository,
            PlayerStatisticsRepository statsRepository,
            OAuthExchangeStore exchangeStore,
            @Lazy PasswordEncoder passwordEncoder,
            TransactionalEmailService emailService,
            EmailTemplateBuilder templates
    ) {
        this.userRepository = userRepository;
        this.oauthAccountRepository = oauthAccountRepository;
        this.statsRepository = statsRepository;
        this.exchangeStore = exchangeStore;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.templates = templates;
    }

    @Override
    @Transactional
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication)
            throws IOException, ServletException {
        String baseUrl = frontendUrl.replaceAll("/+$", "");
        if (!(authentication instanceof OAuth2AuthenticationToken oauthToken)) {
            getRedirectStrategy().sendRedirect(request, response, baseUrl + "/login?oauthError=invalid_response");
            return;
        }

        String provider = oauthToken.getAuthorizedClientRegistrationId().toUpperCase();
        OAuth2User principal = oauthToken.getPrincipal();

        String subject = str(principal.getAttribute("sub"));
        String email = str(principal.getAttribute("email"));
        Object evAttr = principal.getAttribute("email_verified");
        boolean emailVerified = Boolean.TRUE.equals(evAttr) || "true".equalsIgnoreCase(String.valueOf(evAttr));
        String name = str(principal.getAttribute("name"));
        String picture = str(principal.getAttribute("picture"));

        if (subject == null || subject.isBlank() || email == null || email.isBlank()) {
            getRedirectStrategy().sendRedirect(request, response, baseUrl + "/login?oauthError=missing_identity");
            return;
        }

        String cleanEmail = email.trim().toLowerCase();

        // 1. Primary lookup strictly by (provider, provider_subject)
        Optional<OAuthAccount> existingLink = oauthAccountRepository.findByProviderAndProviderSubject(provider, subject);
        if (existingLink.isPresent()) {
            User user = existingLink.get().getUser();
            user.setLastActiveAt(Instant.now());
            userRepository.save(user);
            if (user.isEmailNotificationsEnabled()) {
                emailService.sendAsync(
                        user.getEmail(),
                        "Signed in to HandCricket Arena",
                        templates.signInAlert(user.getDisplayName(), "Google", baseUrl),
                        "SIGN_IN"
                );
            }
            String code = exchangeStore.createLoginCode(user.getId());
            getRedirectStrategy().sendRedirect(request, response, baseUrl + "/auth/oauth2/callback?code=" + enc(code));
            return;
        }

        // 2. Check if an account with the same email already exists — require explicit verified linking
        Optional<User> existingUser = userRepository.findByEmail(cleanEmail);
        if (existingUser.isPresent()) {
            if (!emailVerified) {
                getRedirectStrategy().sendRedirect(request, response, baseUrl + "/login?oauthError=unverified_email");
                return;
            }
            String linkToken = exchangeStore.createLinkToken(provider, subject, cleanEmail, true, name, picture);
            getRedirectStrategy().sendRedirect(request, response,
                    baseUrl + "/auth/link-account?linkToken=" + enc(linkToken) + "&provider=" + enc(provider) + "&email=" + enc(cleanEmail));
            return;
        }

        // 3. New verified OAuth account creation
        String baseUsername = (name != null ? name : cleanEmail.split("@")[0])
                .replaceAll("[^a-zA-Z0-9_]", "").toLowerCase();
        if (baseUsername.length() < 3) baseUsername = "player";
        if (baseUsername.length() > 22) baseUsername = baseUsername.substring(0, 22);
        String username = baseUsername;
        int i = 1;
        while (userRepository.existsByUsernameIgnoreCase(username)) {
            username = baseUsername + i++;
        }

        User newUser = new User(name != null ? name : username, username, cleanEmail, passwordEncoder.encode(UUID.randomUUID().toString()));
        newUser.setRole(Role.ROLE_USER);
        newUser.setEmailVerified(emailVerified);
        newUser.setHasPassword(false);
        newUser.setAvatarUrl(picture);
        User saved = userRepository.save(newUser);

        statsRepository.save(new PlayerStatistics(saved));
        oauthAccountRepository.save(new OAuthAccount(saved, provider, subject, cleanEmail, emailVerified));

        emailService.sendAsync(
                saved.getEmail(),
                "Welcome to HandCricket Arena!",
                templates.welcome(saved.getDisplayName(), baseUrl),
                "WELCOME"
        );

        String code = exchangeStore.createLoginCode(saved.getId());
        getRedirectStrategy().sendRedirect(request, response, baseUrl + "/auth/oauth2/callback?code=" + enc(code));
    }

    private String str(Object o) { return o == null ? null : String.valueOf(o); }
    private String enc(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }
}
