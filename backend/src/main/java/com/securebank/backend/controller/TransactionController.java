
package com.securebank.backend.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.securebank.backend.dto.TransactionResponse;
import com.securebank.backend.entity.BankTransaction;
import com.securebank.backend.service.TransactionService;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    // Deposit money
    @PostMapping("/deposit/{accountId}")
    @ResponseStatus(HttpStatus.CREATED)
    public BankTransaction deposit(
            @PathVariable Long accountId,
            @RequestParam BigDecimal amount,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            Authentication authentication) {

        return transactionService.deposit(
                accountId,
                amount,
                authentication.getName(),
                idempotencyKey
        );
    }

    // Withdraw money
    @PostMapping("/withdraw/{accountId}")
    @ResponseStatus(HttpStatus.CREATED)
    public BankTransaction withdraw(
            @PathVariable Long accountId,
            @RequestParam BigDecimal amount,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            Authentication authentication) {

        return transactionService.withdraw(
                accountId,
                amount,
                authentication.getName(),
                idempotencyKey
        );
    }

    // Transfer money
    @PostMapping("/transfer")
    public String transfer(
            @RequestParam Long senderAccountId,
            @RequestParam String receiverAccountNumber,
            @RequestParam BigDecimal amount,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            Authentication authentication) {

        transactionService.transfer(
                senderAccountId,
                receiverAccountNumber,
                amount,
                authentication.getName(),
                idempotencyKey
        );

        return "Money transferred successfully!";
    }

    // Get transaction history
    @GetMapping("/customer/{customerId}")
    public List<TransactionResponse> getCustomerTransactions(
            @PathVariable Long customerId,
            Authentication authentication) {

        return transactionService.getCustomerTransactions(
                customerId,
                authentication.getName()
        );
    }
}
