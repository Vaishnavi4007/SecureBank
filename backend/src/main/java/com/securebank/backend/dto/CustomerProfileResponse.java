
package com.securebank.backend.dto;

public record CustomerProfileResponse(
        Long id,
        String fullName,
        String email,
        String phoneNumber
) {
}
