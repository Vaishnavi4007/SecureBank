
package com.securebank.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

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

    // Create an account for the authenticated customer
    @Transactional
    public AccountResponse createAccount(
            Long customerId,
            String accountType,
            String authenticatedEmail) {

        // Validate account type
        if (accountType == null || accountType.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Account type is required."
            );
        }

        // Find the authenticated customer
        Customer customer = customerRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer not found."
                ));

        // Verify customer ownership
        verifyCustomerOwnership(customer, customerId);

        // Generate a unique account number
        String accountNumber;

        do {
            accountNumber = "SB" +
                    UUID.randomUUID()
                            .toString()
                            .replace("-", "")
                            .substring(0, 12)
                            .toUpperCase(Locale.ROOT);

        } while (accountRepository.existsByAccountNumber(accountNumber));

        // Create account
        Account account = new Account();

        account.setAccountNumber(accountNumber);
        account.setAccountType(accountType.trim().toUpperCase(Locale.ROOT));
        account.setBalance(BigDecimal.ZERO);
        account.setCreatedAt(LocalDateTime.now());
        account.setStatus("ACTIVE");
        account.setCustomer(customer);

        Account savedAccount = accountRepository.save(account);

        return convertToResponse(savedAccount);
    }

    // Get all accounts belonging to the authenticated customer
    @Transactional(readOnly = true)
    public List<AccountResponse> getCustomerAccounts(
            Long customerId,
            String authenticatedEmail) {

        Customer customer = customerRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer not found."
                ));

        // Verify customer ownership
        verifyCustomerOwnership(customer, customerId);

        List<Account> accounts =
                accountRepository.findByCustomerId(customerId);

        return accounts.stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Check whether the requested customer ID belongs to the logged-in user
    private void verifyCustomerOwnership(
            Customer customer,
            Long customerId) {

        if (customerId == null ||
                !customer.getId().equals(customerId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access these accounts."
            );
        }
    }

    // Convert Account entity into AccountResponse DTO
    private AccountResponse convertToResponse(Account account) {

        return new AccountResponse(
                account.getId(),
                account.getAccountNumber(),
                account.getAccountType(),
                account.getBalance(),
                account.getCreatedAt(),
                account.getStatus(),
                account.getCustomer().getId()
        );
    }
}
