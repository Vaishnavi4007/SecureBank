
package com.securebank.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
        Long id,
        String transactionType,
        BigDecimal amount,
        LocalDateTime transactionDate,
        String status,
        Long accountId,
        String accountNumber
) {
}
