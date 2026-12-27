package com.handcricket.arena.oauth;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Component
public class OAuth2AuthenticationFailureHandler extends SimpleUrlAuthenticationFailureHandler {

    private static final Logger log = LoggerFactory.getLogger(OAuth2AuthenticationFailureHandler.class);

    @Value("${app.frontend.url:http://localhost:4000}")
    private String frontendUrl;

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response, AuthenticationException exception)
            throws IOException, ServletException {
        String rawCode = "oauth_failed";
        if (exception instanceof OAuth2AuthenticationException oae && oae.getError() != null && oae.getError().getErrorCode() != null) {
            rawCode = oae.getError().getErrorCode().trim().toLowerCase(Locale.ROOT);
        }
        log.error("OAuth2 authentication failed [{}]: {}", rawCode, exception.getMessage(), exception);

        String mapped = mapErrorCode(rawCode);
        String msg = URLEncoder.encode(mapped, StandardCharsets.UTF_8);
        getRedirectStrategy().sendRedirect(request, response, frontendUrl.replaceAll("/+$", "") + "/login?oauthError=" + msg);
    }

    private String mapErrorCode(String rawCode) {
        return switch (rawCode) {
            case "authorization_request_not_found" -> "state_expired";
            case "access_denied" -> "access_denied";
            case "invalid_client", "unauthorized_client" -> "invalid_client";
            case "invalid_grant", "redirect_uri_mismatch" -> "redirect_mismatch";
            case "invalid_token_response", "invalid_user_info_response", "invalid_id_token" -> "token_error";
            default -> "oauth_failed";
        };
    }
}
