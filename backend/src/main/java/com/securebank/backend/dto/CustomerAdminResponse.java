
package com.securebank.backend.dto;

public record CustomerAdminResponse(
        Long id,
        String fullName,
        String email,
        String phoneNumber,
        String role,
        String status
) {
}
