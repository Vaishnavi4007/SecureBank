
package com.securebank.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.securebank.backend.dto.AccountResponse;
import com.securebank.backend.entity.Account;
import com.securebank.backend.service.AccountService;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    // Create a new account
    @PostMapping("/create/{customerId}")
    @ResponseStatus(HttpStatus.CREATED)
    public Account createAccount(
            @PathVariable Long customerId,
            @RequestParam String accountType,
            Authentication authentication) {

        return accountService.createAccount(
                customerId,
                accountType,
                authentication.getName()
        );
    }

    // Get all accounts of a customer
    @GetMapping("/customer/{customerId}")
    public List<AccountResponse> getCustomerAccounts(
            @PathVariable Long customerId,
            Authentication authentication) {

        return accountService.getCustomerAccounts(
                customerId,
                authentication.getName()
        );
    }
}
