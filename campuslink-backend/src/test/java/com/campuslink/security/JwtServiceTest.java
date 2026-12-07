package com.campuslink.security;

import com.campuslink.config.JwtProperties;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    @Test
    void refreshTokenHasNoExpiryWhenConfiguredAsPersistent() {
        JwtProperties properties = new JwtProperties();
        properties.setSecret("test-secret-key-with-at-least-256-bits-0123456789");
        properties.setIssuer("campuslink-test");
        properties.setRefreshTokenExpirationMs(0);
        JwtService jwtService = new JwtService(properties);
        UserDetails user = User.withUsername("member@example.com")
                .password("not-used")
                .authorities(List.of())
                .build();

        String token = jwtService.generateRefreshToken(user, UUID.randomUUID());

        assertThat(jwtService.isRefreshToken(token)).isTrue();
        assertThat(jwtService.extractClaim(token, Claims::getExpiration)).isNull();
    }

    @Test
    void refreshTokenKeepsConfiguredExpiryWhenPositive() {
        JwtProperties properties = new JwtProperties();
        properties.setSecret("test-secret-key-with-at-least-256-bits-0123456789");
        properties.setIssuer("campuslink-test");
        properties.setRefreshTokenExpirationMs(60_000);
        JwtService jwtService = new JwtService(properties);
        UserDetails user = User.withUsername("member@example.com")
                .password("not-used")
                .authorities(List.of())
                .build();

        String token = jwtService.generateRefreshToken(user, UUID.randomUUID());

        assertThat(jwtService.extractClaim(token, Claims::getExpiration)).isNotNull();
    }
}
