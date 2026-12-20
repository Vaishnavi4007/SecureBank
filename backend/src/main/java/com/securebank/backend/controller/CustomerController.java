
package com.securebank.backend.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.security.core.Authentication;

import jakarta.validation.Valid;

import com.securebank.backend.dto.RegisterRequest;
import com.securebank.backend.dto.LoginRequest;
import com.securebank.backend.dto.LoginResponse;
import com.securebank.backend.dto.CustomerProfileResponse;
import com.securebank.backend.dto.ProfileUpdateRequest;
import com.securebank.backend.dto.ChangePasswordRequest;
import com.securebank.backend.dto.ForgotPasswordRequest;
import com.securebank.backend.dto.ForgotPasswordResponse;
import com.securebank.backend.dto.VerifySecurityAnswerRequest;
import com.securebank.backend.dto.ResetPasswordRequest;

import com.securebank.backend.entity.Customer;

import com.securebank.backend.service.CustomerService;
import com.securebank.backend.service.JwtService;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;
    private final JwtService jwtService;

    public CustomerController(
            CustomerService customerService,
            JwtService jwtService) {

        this.customerService = customerService;
        this.jwtService = jwtService;
    }

    // Customer Registration - Secure Response
    @PostMapping("/register")
    public CustomerProfileResponse registerCustomer(
            @Valid @RequestBody RegisterRequest request) {

        return customerService.registerCustomer(request);
    }

    // Customer Login
    @PostMapping("/login")
    public LoginResponse loginCustomer(
            @Valid @RequestBody LoginRequest request) {

        Customer customer = customerService.loginCustomer(request);

        String token = jwtService.generateToken(customer);

        return new LoginResponse(
                token,
                customer.getId(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getRole()
        );
    }

    // Get logged-in customer profile
    @GetMapping("/profile")
    public CustomerProfileResponse getProfile(
            Authentication authentication) {

        String email = authentication.getName();

        return customerService.getCustomerProfileResponse(email);
    }

    // Update logged-in customer profile
    @PutMapping("/profile")
    public CustomerProfileResponse updateProfile(
            Authentication authentication,
            @Valid @RequestBody ProfileUpdateRequest request) {

        String email = authentication.getName();

        return customerService.updateCustomerProfile(email, request);
    }

    // Change logged-in customer password
    @PostMapping("/change-password")
    public Map<String, String> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request) {

        String email = authentication.getName();

        customerService.changePassword(email, request);

        return Map.of(
                "message",
                "Password changed successfully!"
        );
    }

    // Forgot Password - Get Security Question
    @PostMapping("/forgot-password")
    public ForgotPasswordResponse forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {

        return customerService.getSecurityQuestion(request.email());
    }

    // Verify Security Answer
    @PostMapping("/verify-security-answer")
    public Map<String, String> verifySecurityAnswer(
            @Valid @RequestBody VerifySecurityAnswerRequest request) {

        String resetToken =
                customerService.verifySecurityAnswer(request);

        return Map.of(
                "message", "Security answer verified successfully!",
                "resetToken", resetToken
        );
    }

    // Reset Password
    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {

        customerService.resetPassword(request);

        return Map.of(
                "message",
                "Password reset successfully!"
        );
    }
}
