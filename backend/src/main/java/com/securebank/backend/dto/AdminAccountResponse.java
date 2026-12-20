
package com.securebank.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminAccountResponse(
        Long id,
        String accountNumber,
        String accountType,
        BigDecimal balance,
        LocalDateTime createdAt,
        String status,
        Long customerId,
        String customerName,
        String customerEmail
) {
}
