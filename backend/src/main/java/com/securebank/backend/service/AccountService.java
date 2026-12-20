
package com.securebank.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.securebank.backend.dto.AccountResponse;
import com.securebank.backend.entity.Account;
import com.securebank.backend.entity.Customer;
import com.securebank.backend.repository.AccountRepository;
import com.securebank.backend.repository.CustomerRepository;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final CustomerRepository customerRepository;

    public AccountService(
            AccountRepository accountRepository,
            CustomerRepository customerRepository) {

        this.accountRepository = accountRepository;
        this.customerRepository = customerRepository;
    }

    // Create account only for the authenticated customer
    @Transactional
    public Account createAccount(
            Long customerId,
            String accountType,
            String authenticatedEmail) {

        Customer customer = customerRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() ->
                        new RuntimeException("Customer not found!"));

        // Verify that the requested customer ID belongs to the logged-in user
        if (!customer.getId().equals(customerId)) {
            throw new ResponseStatusException(
        HttpStatus.FORBIDDEN,
        "You are not authorized to access these accounts!"
);
        }

        Account account = new Account();

        String accountNumber;

        do {
            accountNumber = "SB" +
                    UUID.randomUUID().toString()
                            .replace("-", "")
                            .substring(0, 12)
                            .toUpperCase();

        } while (accountRepository.existsByAccountNumber(accountNumber));

        account.setAccountNumber(accountNumber);
        account.setAccountType(accountType);
        account.setBalance(BigDecimal.ZERO);
        account.setCreatedAt(LocalDateTime.now());
        account.setStatus("ACTIVE");
        account.setCustomer(customer);

        return accountRepository.save(account);
    }

    // Get accounts only for the authenticated customer
    @Transactional(readOnly = true)
    public List<AccountResponse> getCustomerAccounts(
            Long customerId,
            String authenticatedEmail) {

        Customer customer = customerRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() ->
                        new RuntimeException("Customer not found!"));

        if (!customer.getId().equals(customerId)) {
            throw new RuntimeException(
                    "You are not authorized to access these accounts!");
        }

        List<Account> accounts =
                accountRepository.findByCustomerId(customerId);

        return accounts.stream()
                .map(account -> new AccountResponse(
                        account.getId(),
                        account.getAccountNumber(),
                        account.getAccountType(),
                        account.getBalance(),
                        account.getCreatedAt(),
                        account.getStatus(),
                        account.getCustomer().getId()
                ))
                .toList();
    }
}
