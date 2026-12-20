package com.securebank.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.securebank.backend.dto.AdminTransactionResponse;
import com.securebank.backend.entity.BankTransaction;
import com.securebank.backend.repository.TransactionRepository;

@RestController
@RequestMapping("/api/admin/transactions")
public class AdminTransactionController {

    private final TransactionRepository transactionRepository;

    public AdminTransactionController(
            TransactionRepository transactionRepository) {

        this.transactionRepository = transactionRepository;
    }

    // Admin: Get all bank transactions
    @GetMapping
    public List<AdminTransactionResponse> getAllTransactions() {

        List<BankTransaction> transactions =
                transactionRepository.findAllByOrderByTransactionDateDesc();

        return transactions.stream()
                .map(transaction -> new AdminTransactionResponse(
                        transaction.getId(),
                        transaction.getTransactionType(),
                        transaction.getAmount(),
                        transaction.getTransactionDate(),
                        transaction.getStatus(),
                        transaction.getAccount().getId(),
                        transaction.getAccount().getAccountNumber(),
                        transaction.getAccount().getCustomer().getId(),
                        transaction.getAccount().getCustomer().getFullName(),
                        transaction.getAccount().getCustomer().getEmail()
                ))
                .toList();
    }
}