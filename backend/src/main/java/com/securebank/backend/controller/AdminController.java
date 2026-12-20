
package com.securebank.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

import com.securebank.backend.dto.CustomerAdminResponse;
import com.securebank.backend.dto.ChangePasswordRequest;
import com.securebank.backend.entity.Customer;
import com.securebank.backend.repository.CustomerRepository;
import com.securebank.backend.repository.AccountRepository;
import com.securebank.backend.repository.TransactionRepository;
import com.securebank.backend.service.CustomerService;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final CustomerRepository customerRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final CustomerService customerService;

    public AdminController(
            CustomerRepository customerRepository,
            AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            CustomerService customerService) {

        this.customerRepository = customerRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.customerService = customerService;
    }

    // Admin dashboard access
    @GetMapping("/dashboard")
    public Map<String, String> getAdminDashboard(
            Authentication authentication) {

        return Map.of(
                "message", "Welcome to SecureBank Admin Dashboard!",
                "adminEmail", authentication.getName(),
                "role", "ADMIN"
        );
    }

    // Dashboard statistics
    @GetMapping("/dashboard/stats")
    public Map<String, Long> getDashboardStats() {

        return Map.of(
                "totalCustomers", customerRepository.countByRole("CUSTOMER"),
                "totalAccounts", accountRepository.count(),
                "totalTransactions", transactionRepository.count()
        );
    }

    // View all customers
    @GetMapping("/customers")
    public List<CustomerAdminResponse> getAllCustomers() {

        return customerRepository.findByRole("CUSTOMER")
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Block a customer
    @PutMapping("/customers/{id}/block")
    public Map<String, String> blockCustomer(@PathVariable Long id) {

        Customer customer = getCustomer(id);

        customer.setStatus("BLOCKED");
        customerRepository.save(customer);

        return Map.of(
                "message", "Customer blocked successfully",
                "customerEmail", customer.getEmail(),
                "status", customer.getStatus()
        );
    }

    // Unblock a customer
    @PutMapping("/customers/{id}/unblock")
    public Map<String, String> unblockCustomer(@PathVariable Long id) {

        Customer customer = getCustomer(id);

        customer.setStatus("ACTIVE");
        customerRepository.save(customer);

        return Map.of(
                "message", "Customer unblocked successfully",
                "customerEmail", customer.getEmail(),
                "status", customer.getStatus()
        );
    }

    // Admin changes own password
    @PostMapping("/change-password")
    public Map<String, String> changeAdminPassword(
            Authentication authentication,
            @RequestBody ChangePasswordRequest request) {

        String adminEmail = authentication.getName();

        customerService.changePassword(adminEmail, request);

        return Map.of(
                "message",
                "Administrator password changed successfully!"
        );
    }

    // Find customer and ensure the account belongs to a CUSTOMER
    private Customer getCustomer(Long id) {

        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer not found"
                ));

        if (!"CUSTOMER".equalsIgnoreCase(customer.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only customer accounts can be blocked or unblocked"
            );
        }

        return customer;
    }

    // Convert entity into safe response DTO
    private CustomerAdminResponse convertToResponse(Customer customer) {

        return new CustomerAdminResponse(
                customer.getId(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getPhoneNumber(),
                customer.getRole(),
                customer.getStatus()
        );
    }
}
