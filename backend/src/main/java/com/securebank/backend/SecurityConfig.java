
package com.securebank.backend;

import java.util.List;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.securebank.backend.repository.CustomerRepository;
import com.securebank.backend.security.JwtAuthenticationFilter;
import com.securebank.backend.service.JwtService;

@Configuration
public class SecurityConfig {

    // Configure CORS
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173")
        );

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "DELETE", "OPTIONS")
        );

        configuration.setAllowedHeaders(
                List.of("Content-Type", "Authorization", "Idempotency-Key")
        );

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    // Create JWT Authentication Filter
    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter(
            JwtService jwtService,
            CustomerRepository customerRepository) {

        return new JwtAuthenticationFilter(
                jwtService,
                customerRepository
        );
    }

    // Prevent automatic servlet-container registration.
    // The JWT filter will run through Spring Security only.
    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter>
            jwtFilterRegistration(JwtAuthenticationFilter filter) {

        FilterRegistrationBean<JwtAuthenticationFilter> registration =
                new FilterRegistrationBean<>(filter);

        registration.setEnabled(false);

        return registration;
    }

    // Configure Spring Security
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter)
            throws Exception {

        http
            // CORS
            .cors(cors ->
                    cors.configurationSource(corsConfigurationSource())
            )

            // Disable CSRF for stateless JWT authentication
            .csrf(csrf -> csrf.disable())

            // Stateless session management
            .sessionManagement(session ->
                    session.sessionCreationPolicy(
                            SessionCreationPolicy.STATELESS
                    )
            )

            // Add JWT filter before UsernamePasswordAuthenticationFilter
            .addFilterBefore(
                    jwtAuthenticationFilter,
                    UsernamePasswordAuthenticationFilter.class
            )

            // Authorization rules
            .authorizeHttpRequests(auth -> auth

                    // Public endpoints
                    .requestMatchers(
                            "/",
                            "/error"
                    ).permitAll()

                    // Customer registration and login
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/customers/register",
                            "/api/customers/login"
                    ).permitAll()

                    // Forgot password endpoints
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/customers/forgot-password",
                            "/api/customers/verify-security-answer",
                            "/api/customers/reset-password"
                    ).permitAll()

                    // Admin-only endpoints
                    .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                    // Customer-only endpoints
                    .requestMatchers("/api/customers/**")
                    .hasRole("CUSTOMER")

                    // All remaining endpoints require authentication
                    .anyRequest().authenticated()
            );

        return http.build();
    }
}
