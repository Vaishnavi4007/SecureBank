
package com.securebank.backend.service;

import java.util.Date;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.securebank.backend.entity.Customer;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import javax.crypto.SecretKey;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.expiration}")
    private long jwtExpiration;

    // Convert Base64 secret into a secure signing key
    private SecretKey getSigningKey() {

        byte[] keyBytes = Decoders.BASE64.decode(secretKey);

        return Keys.hmacShaKeyFor(keyBytes);
    }

    // Generate JWT token
    public String generateToken(Customer customer) {

        return Jwts.builder()
                .subject(customer.getEmail())
                .claim("customerId", customer.getId())
                .issuedAt(new Date())
                .expiration(
                    new Date(System.currentTimeMillis() + jwtExpiration)
                )
                .signWith(getSigningKey())
                .compact();
    }

    // Extract email from JWT token
    public String extractEmail(String token) {

        return extractAllClaims(token).getSubject();
    }

    // Extract all claims from JWT token
    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // Validate JWT token
    public boolean isTokenValid(String token, Customer customer) {

        try {

            String email = extractEmail(token);

            return email.equals(customer.getEmail())
                    && extractAllClaims(token).getExpiration().after(new Date());

        } catch (Exception exception) {

            return false;
        }
    }
}
