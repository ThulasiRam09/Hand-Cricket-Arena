package com.handcricket.arena.service;

import com.handcricket.arena.dto.AuthResponse;
import com.handcricket.arena.dto.LoginRequest;
import com.handcricket.arena.dto.RegisterRequest;
import com.handcricket.arena.email.EmailAuthService;
import com.handcricket.arena.entity.PlayerStatistics;
import com.handcricket.arena.entity.Role;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.UnauthorizedException;
import com.handcricket.arena.repository.PlayerStatisticsRepository;
import com.handcricket.arena.repository.UserRepository;
import com.handcricket.arena.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PlayerStatisticsRepository playerStatisticsRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final EmailService emailService;
    private final EmailAuthService emailAuthService;
    private final OnlinePresenceService onlinePresenceService;

    @Value("${app.auth.require-email-verification:true}")
    private boolean requireEmailVerification;

    public AuthService(
            UserRepository userRepository,
            PlayerStatisticsRepository playerStatisticsRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            EmailService emailService,
            EmailAuthService emailAuthService,
            OnlinePresenceService onlinePresenceService
    ) {
        this.userRepository = userRepository;
        this.playerStatisticsRepository = playerStatisticsRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.emailService = emailService;
        this.emailAuthService = emailAuthService;
        this.onlinePresenceService = onlinePresenceService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String cleanUsername = request.username().trim();
        String cleanEmail = request.email().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(cleanUsername)) {
            throw new BadRequestException("Username '" + cleanUsername + "' is already taken.");
        }
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new BadRequestException("Email '" + cleanEmail + "' is already registered.");
        }

        User user = new User(
                request.fullName(),
                cleanUsername,
                cleanEmail,
                passwordEncoder.encode(request.password())
        );
        user.setRole(Role.ROLE_USER);
        user.setHasPassword(true);
        user.setEmailVerified(!requireEmailVerification);
        User savedUser = userRepository.save(user);

        playerStatisticsRepository.save(new PlayerStatistics(savedUser));
        onlinePresenceService.touch(savedUser.getId());

        if (requireEmailVerification) {
            emailAuthService.issueAndSendVerification(savedUser);
            // Do not issue full session token until email is verified
            return new AuthResponse(null, savedUser.getId(), savedUser.getUsername(), savedUser.getEmail(),
                    savedUser.getRole().name(), false, true);
        } else {
            try {
                emailService.sendWelcomeEmail(savedUser.getEmail(), savedUser.getUsername(), "EMAIL_PASSWORD");
            } catch (Exception ignored) {}
            String token = jwtTokenProvider.generateTokenFromUser(savedUser.getId(), savedUser.getUsername(), savedUser.getEmail());
            return new AuthResponse(token, savedUser.getId(), savedUser.getUsername(), savedUser.getEmail(),
                    savedUser.getRole().name(), true, false);
        }
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String identifier = request.usernameOrEmail().trim();
        User user = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier.toLowerCase()))
                .orElseThrow(() -> new UnauthorizedException("Invalid username/email or password"));

        if (!user.isHasPassword() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid username/email or password");
        }

        if (requireEmailVerification && !user.isEmailVerified()) {
            throw new UnauthorizedException("Please verify your email address before signing in. Check your inbox or request a new verification link.");
        }

        user.setLastActiveAt(Instant.now());
        userRepository.save(user);
        onlinePresenceService.touch(user.getId());

        if (user.isEmailNotificationsEnabled()) {
            try {
                emailService.sendSignInEmail(user.getEmail(), user.getDisplayName(), "Email & Password");
            } catch (Exception ignored) {}
        }

        String token = jwtTokenProvider.generateTokenFromUser(user.getId(), user.getUsername(), user.getEmail());
        return new AuthResponse(token, user.getId(), user.getUsername(), user.getEmail(),
                user.getRole().name(), user.isEmailVerified(), false);
    }

    @Transactional(readOnly = true)
    public AuthResponse refreshToken(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("User session is no longer valid"));
        onlinePresenceService.touch(user.getId());
        String token = jwtTokenProvider.generateTokenFromUser(user.getId(), user.getUsername(), user.getEmail());
        return new AuthResponse(token, user.getId(), user.getUsername(), user.getEmail(),
                user.getRole().name(), user.isEmailVerified(), false);
    }

    public void logout(Long userId) {
        if (userId != null) {
            onlinePresenceService.clearOnline(userId);
        }
    }
}
