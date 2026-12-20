
package com.securebank.backend.security;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import com.securebank.backend.entity.Customer;
import com.securebank.backend.repository.CustomerRepository;
import com.securebank.backend.service.JwtService;

import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomerRepository customerRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomerRepository customerRepository) {

        this.jwtService = jwtService;
        this.customerRepository = customerRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // Continue if there is no Bearer token
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {

            // Extract email from validated JWT
            String email = jwtService.extractEmail(token);

            if (email != null &&
                    SecurityContextHolder.getContext().getAuthentication() == null) {

                // Find customer in database
                Optional<Customer> customerOptional =
                        customerRepository.findByEmail(email);

                if (customerOptional.isPresent()) {

                    Customer customer = customerOptional.get();

                    // Reject blocked customers and admins
                    if (!"ACTIVE".equalsIgnoreCase(customer.getStatus())) {

                        SecurityContextHolder.clearContext();

                        response.setStatus(
                                HttpServletResponse.SC_FORBIDDEN
                        );

                        response.setContentType("application/json");
                        response.setCharacterEncoding("UTF-8");

                        response.getWriter().write(
                                "{\"message\":\"Your account is blocked. Please contact bank support.\"}"
                        );

                        return;
                    }

                    // Read role from database
                    String role = customer.getRole();

                    if (role == null || role.isBlank()) {
                        SecurityContextHolder.clearContext();
                        response.sendError(
                                HttpServletResponse.SC_FORBIDDEN
                        );
                        return;
                    }

                    // Normalize role
                    role = role.trim().toUpperCase();

                    if (role.startsWith("ROLE_")) {
                        role = role.substring(5);
                    }

                    // Allow only CUSTOMER and ADMIN
                    if (!role.equals("CUSTOMER") &&
                            !role.equals("ADMIN")) {

                        SecurityContextHolder.clearContext();
                        response.sendError(
                                HttpServletResponse.SC_FORBIDDEN
                        );
                        return;
                    }

                    // Create Spring Security authority
                    SimpleGrantedAuthority authority =
                            new SimpleGrantedAuthority("ROLE_" + role);

                    // Create authenticated user
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    email,
                                    null,
                                    List.of(authority)
                            );

                    // Attach request details
                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request)
                    );

                    // Store authentication
                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);
                }
            }

        } catch (JwtException | IllegalArgumentException exception) {

            // Invalid or expired JWT
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
