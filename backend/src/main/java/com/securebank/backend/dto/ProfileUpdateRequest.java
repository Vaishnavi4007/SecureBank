
package com.securebank.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100, message = "Name must contain 2 to 100 characters")
        String fullName,

        @NotBlank(message = "Phone number is required")
        @Pattern(
            regexp = "^[0-9]{10}$",
            message = "Phone number must contain exactly 10 digits"
        )
        String phoneNumber

) {
}
