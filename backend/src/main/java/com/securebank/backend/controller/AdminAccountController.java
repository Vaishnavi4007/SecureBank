
package com.securebank.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.securebank.backend.dto.AdminAccountResponse;
import com.securebank.backend.entity.Account;
import com.securebank.backend.repository.AccountRepository;

@RestController
@RequestMapping("/api/admin/accounts")
public class AdminAccountController {

    private final AccountRepository accountRepository;

    public AdminAccountController(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    // Admin: Get all bank accounts
    @GetMapping
    public List<AdminAccountResponse> getAllAccounts() {

        List<Account> accounts =
                accountRepository.findAllByOrderByIdDesc();

        return accounts.stream()
                .map(account -> new AdminAccountResponse(
                        account.getId(),
                        account.getAccountNumber(),
                        account.getAccountType(),
                        account.getBalance(),
                        account.getCreatedAt(),
                        account.getStatus(),
                        account.getCustomer().getId(),
                        account.getCustomer().getFullName(),
                        account.getCustomer().getEmail()
                ))
                .toList();
    }
}
