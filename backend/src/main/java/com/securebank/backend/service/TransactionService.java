package com.securebank.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.securebank.backend.dto.TransactionResponse;
import com.securebank.backend.entity.Account;
import com.securebank.backend.entity.BankTransaction;
import com.securebank.backend.entity.Customer;
import com.securebank.backend.entity.IdempotencyRequest;
import com.securebank.backend.repository.AccountRepository;
import com.securebank.backend.repository.CustomerRepository;
import com.securebank.backend.repository.TransactionRepository;
import com.securebank.backend.repository.IdempotencyRequestRepository;

@Service
public class TransactionService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final CustomerRepository customerRepository;
    private final IdempotencyRequestRepository idempotencyRequestRepository;

    public TransactionService(
            AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            CustomerRepository customerRepository,
            IdempotencyRequestRepository idempotencyRequestRepository) {

        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.customerRepository = customerRepository;
        this.idempotencyRequestRepository = idempotencyRequestRepository;
    }

    private Customer getAuthenticatedCustomer(String email) {
        return customerRepository.findByEmailForUpdate(email)
                .orElseThrow(() ->
                        new RuntimeException("Customer not found!"));
    }

    private void registerIdempotencyKey(
            Customer customer,
            String key,
            String requestType) {

        if (key == null || key.isBlank() || key.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid Idempotency-Key is required!");
        }

        boolean alreadyUsed =
                idempotencyRequestRepository
                        .existsByCustomerIdAndIdempotencyKey(
                                customer.getId(), key);

        if (alreadyUsed) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This transaction request has already been processed!");
        }

        IdempotencyRequest request = new IdempotencyRequest();
        request.setCustomer(customer);
        request.setIdempotencyKey(key);
        request.setRequestType(requestType);
        request.setCreatedAt(LocalDateTime.now());

        idempotencyRequestRepository.save(request);
    }

    @Transactional
    public BankTransaction deposit(
            Long accountId,
            BigDecimal amount,
            String authenticatedEmail,
            String idempotencyKey) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException(
                    "Deposit amount must be greater than zero!");
        }

        Customer customer = getAuthenticatedCustomer(authenticatedEmail);
        registerIdempotencyKey(customer, idempotencyKey, "DEPOSIT");

        Account account = accountRepository.findByIdForUpdate(accountId)
                .orElseThrow(() ->
                        new RuntimeException("Account not found!"));

        if (!account.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access this account!");
        }

        if (!"ACTIVE".equals(account.getStatus())) {
            throw new RuntimeException("Account is not active!");
        }

        account.setBalance(account.getBalance().add(amount));

        BankTransaction transaction = new BankTransaction();
        transaction.setTransactionType("DEPOSIT");
        transaction.setAmount(amount);
        transaction.setTransactionDate(LocalDateTime.now());
        transaction.setStatus("SUCCESS");
        transaction.setAccount(account);

        accountRepository.save(account);
        return transactionRepository.save(transaction);
    }

    @Transactional
    public BankTransaction withdraw(
            Long accountId,
            BigDecimal amount,
            String authenticatedEmail,
            String idempotencyKey) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException(
                    "Withdrawal amount must be greater than zero!");
        }

        Customer customer = getAuthenticatedCustomer(authenticatedEmail);
        registerIdempotencyKey(customer, idempotencyKey, "WITHDRAWAL");

        Account account = accountRepository.findByIdForUpdate(accountId)
                .orElseThrow(() ->
                        new RuntimeException("Account not found!"));

        if (!account.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access this account!");
        }

        if (!"ACTIVE".equals(account.getStatus())) {
            throw new RuntimeException("Account is not active!");
        }

        if (account.getBalance().compareTo(amount) < 0) {
            throw new RuntimeException("Insufficient balance!");
        }

        account.setBalance(account.getBalance().subtract(amount));

        BankTransaction transaction = new BankTransaction();
        transaction.setTransactionType("WITHDRAWAL");
        transaction.setAmount(amount);
        transaction.setTransactionDate(LocalDateTime.now());
        transaction.setStatus("SUCCESS");
        transaction.setAccount(account);

        accountRepository.save(account);
        return transactionRepository.save(transaction);
    }
        @Transactional
    public void transfer(
            Long senderAccountId,
            String receiverAccountNumber,
            BigDecimal amount,
            String authenticatedEmail,
            String idempotencyKey) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException(
                    "Transfer amount must be greater than zero!");
        }

        if (receiverAccountNumber == null ||
                receiverAccountNumber.isBlank()) {
            throw new RuntimeException(
                    "Receiver account number is required!");
        }

        Customer customer = getAuthenticatedCustomer(authenticatedEmail);
        registerIdempotencyKey(customer, idempotencyKey, "TRANSFER");

        Account senderReference = accountRepository.findById(senderAccountId)
                .orElseThrow(() ->
                        new RuntimeException("Sender account not found!"));

        Account receiverReference = accountRepository
                .findByAccountNumber(receiverAccountNumber)
                .orElseThrow(() ->
                        new RuntimeException("Receiver account not found!"));

        Long firstId = Math.min(
                senderReference.getId(),
                receiverReference.getId());

        Long secondId = Math.max(
                senderReference.getId(),
                receiverReference.getId());

        Account firstAccount = accountRepository.findByIdForUpdate(firstId)
                .orElseThrow(() ->
                        new RuntimeException("Account not found!"));

        Account secondAccount = accountRepository.findByIdForUpdate(secondId)
                .orElseThrow(() ->
                        new RuntimeException("Account not found!"));

        Account senderAccount =
                senderReference.getId().equals(firstId)
                        ? firstAccount : secondAccount;

        Account receiverAccount =
                receiverReference.getId().equals(firstId)
                        ? firstAccount : secondAccount;

        if (!senderAccount.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access the sender account!");
        }

        if (!"ACTIVE".equals(senderAccount.getStatus()) ||
                !"ACTIVE".equals(receiverAccount.getStatus())) {
            throw new RuntimeException("Both accounts must be active!");
        }

        if (senderAccount.getId().equals(receiverAccount.getId())) {
            throw new RuntimeException(
                    "Cannot transfer money to the same account!");
        }

        if (senderAccount.getBalance().compareTo(amount) < 0) {
            throw new RuntimeException("Insufficient balance!");
        }

        senderAccount.setBalance(
                senderAccount.getBalance().subtract(amount));

        receiverAccount.setBalance(
                receiverAccount.getBalance().add(amount));

        accountRepository.save(senderAccount);
        accountRepository.save(receiverAccount);

        BankTransaction debitTransaction = new BankTransaction();
        debitTransaction.setTransactionType("TRANSFER_SENT");
        debitTransaction.setAmount(amount);
        debitTransaction.setTransactionDate(LocalDateTime.now());
        debitTransaction.setStatus("SUCCESS");
        debitTransaction.setAccount(senderAccount);

        transactionRepository.save(debitTransaction);

        BankTransaction creditTransaction = new BankTransaction();
        creditTransaction.setTransactionType("TRANSFER_RECEIVED");
        creditTransaction.setAmount(amount);
        creditTransaction.setTransactionDate(LocalDateTime.now());
        creditTransaction.setStatus("SUCCESS");
        creditTransaction.setAccount(receiverAccount);

        transactionRepository.save(creditTransaction);
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getCustomerTransactions(
            Long customerId,
            String authenticatedEmail) {

        Customer customer = customerRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() ->
                        new RuntimeException("Customer not found!"));

        if (!customer.getId().equals(customerId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to view these transactions!");
        }

        List<BankTransaction> transactions =
                transactionRepository
                        .findByAccountCustomerIdOrderByTransactionDateDesc(
                                customerId);

        return transactions.stream()
                .map(transaction -> new TransactionResponse(
                        transaction.getId(),
                        transaction.getTransactionType(),
                        transaction.getAmount(),
                        transaction.getTransactionDate(),
                        transaction.getStatus(),
                        transaction.getAccount().getId(),
                        transaction.getAccount().getAccountNumber()
                ))
                .toList();
    }
}