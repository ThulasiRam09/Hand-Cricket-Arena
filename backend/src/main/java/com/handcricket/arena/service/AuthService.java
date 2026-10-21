package com.handcricket.arena.service;

import com.handcricket.arena.dto.AuthResponse;
import com.handcricket.arena.dto.LoginRequest;
import com.handcricket.arena.dto.RegisterRequest;
import com.handcricket.arena.entity.PlayerStatistics;
import com.handcricket.arena.entity.Role;
import com.handcricket.arena.entity.User;
import com.handcricket.arena.exception.BadRequestException;
import com.handcricket.arena.exception.UnauthorizedException;
import com.handcricket.arena.repository.PlayerStatisticsRepository;
import com.handcricket.arena.repository.UserRepository;
import com.handcricket.arena.security.JwtTokenProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PlayerStatisticsRepository playerStatisticsRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(
            UserRepository userRepository,
            PlayerStatisticsRepository playerStatisticsRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider
    ) {
        this.userRepository = userRepository;
        this.playerStatisticsRepository = playerStatisticsRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.username())) {
            throw new BadRequestException("Username '" + request.username() + "' is already taken.");
        }
        if (userRepository.existsByEmail(request.email())) {
            throw new BadRequestException("Email '" + request.email() + "' is already registered.");
        }

        User user = new User(
                request.username().trim(),
                request.email().trim().toLowerCase(),
                passwordEncoder.encode(request.password())
        );
        user.setRole(Role.ROLE_USER);
        User savedUser = userRepository.save(user);

        // Initialize player statistics
        PlayerStatistics statistics = new PlayerStatistics(savedUser);
        playerStatisticsRepository.save(statistics);

        String token = jwtTokenProvider.generateTokenFromUser(
                savedUser.getId(),
                savedUser.getUsername(),
                savedUser.getEmail()
        );

        return new AuthResponse(token, savedUser.getId(), savedUser.getUsername(), savedUser.getEmail(), savedUser.getRole().name());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.usernameOrEmail())
                .or(() -> userRepository.findByEmail(request.usernameOrEmail().toLowerCase()))
                .orElseThrow(() -> new UnauthorizedException("Invalid username/email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid username/email or password");
        }

        String token = jwtTokenProvider.generateTokenFromUser(
                user.getId(),
                user.getUsername(),
                user.getEmail()
        );

        return new AuthResponse(token, user.getId(), user.getUsername(), user.getEmail(), user.getRole().name());
    }
}
