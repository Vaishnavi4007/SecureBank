
package com.securebank.backend.dto;

public record LoginResponse(
        String token,
        Long id,
        String fullName,
        String email,
        String role
) {
}
