package com.securebank.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.securebank.backend.entity.BankTransaction;

public interface TransactionRepository
        extends JpaRepository<BankTransaction, Long> {

    // Find transactions for a particular account
    List<BankTransaction> findByAccountId(Long accountId);

    // Find all transactions belonging to a customer
    List<BankTransaction> findByAccountCustomerIdOrderByTransactionDateDesc(
            Long customerId
    );

    // Admin: Find all transactions with account and customer details
    @EntityGraph(attributePaths = {"account", "account.customer"})
    List<BankTransaction> findAllByOrderByTransactionDateDesc();
}