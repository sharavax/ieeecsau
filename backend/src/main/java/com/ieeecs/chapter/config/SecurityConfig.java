package com.ieeecs.chapter.config;

import com.ieeecs.chapter.web.ClientAddress;
import com.ieeecs.chapter.web.RateLimiter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
class SecurityConfig {

    private static final String LOGIN = "/api/auth/login";

    @Bean
    SecurityFilterChain security(HttpSecurity http, RateLimiter limiter, ClientAddress address) throws Exception {
        return http
            .authorizeHttpRequests(a -> a
                .requestMatchers(HttpMethod.POST, "/api/messages").permitAll()
                .requestMatchers("/api/messages/**").authenticated()
                .requestMatchers(HttpMethod.GET, "/**").permitAll()
                .requestMatchers(HttpMethod.HEAD, "/**").permitAll()
                .anyRequest().authenticated())
            .csrf(c -> c.spa())
            .formLogin(f -> f
                .loginProcessingUrl(LOGIN)
                .successHandler((req, res, auth) -> res.setStatus(204))
                .failureHandler((req, res, e) -> res.setStatus(401)))
            .logout(l -> l
                .logoutUrl("/api/auth/logout")
                .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .headers(h -> h.contentSecurityPolicy(p -> p.policyDirectives(
                "default-src 'self'; img-src 'self' data: blob: https://res.cloudinary.com; style-src 'self' 'unsafe-inline'; "
                + "object-src 'none'; base-uri 'self'; frame-ancestors 'none'")))
            .addFilterBefore(loginThrottle(limiter, address), UsernamePasswordAuthenticationFilter.class)
            .build();
    }

    /** Slows down password guessing: 10 attempts per address every 15 minutes. */
    private static OncePerRequestFilter loginThrottle(RateLimiter limiter, ClientAddress address) {
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                    throws ServletException, IOException {
                if (req.getMethod().equals("POST") && req.getRequestURI().equals(LOGIN)
                        && !limiter.tryAcquire("login:" + address.of(req), 10, Duration.ofMinutes(15))) {
                    res.setStatus(429);
                    return;
                }
                chain.doFilter(req, res);
            }
        };
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService admin(PasswordEncoder encoder, Environment environment,
                             @Value("${app.admin.username}") String username,
                             @Value("${app.admin.password}") String password) {
        boolean online = environment.matchesProfiles("cloud");
        if (online && password.length() < 12) {
            throw new IllegalStateException("Set ADMIN_PASSWORD to at least 12 characters");
        }
        if (password.isBlank()) {
            password = UUID.randomUUID().toString();
            System.out.printf("%n  Admin sign-in for this run:  %s  /  %s%n%n", username, password);
        }
        return new InMemoryUserDetailsManager(
            User.withUsername(username).password(encoder.encode(password)).roles("ADMIN").build());
    }
}
