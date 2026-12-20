
package com.securebank.backend.service;

import java.util.Optional;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.securebank.backend.dto.ChangePasswordRequest;
import com.securebank.backend.dto.LoginRequest;
import com.securebank.backend.dto.ProfileUpdateRequest;
import com.securebank.backend.dto.RegisterRequest;
import com.securebank.backend.dto.ForgotPasswordResponse;
import com.securebank.backend.dto.VerifySecurityAnswerRequest;
import com.securebank.backend.dto.ResetPasswordRequest;
import com.securebank.backend.dto.CustomerProfileResponse;

import com.securebank.backend.entity.Customer;
import com.securebank.backend.entity.PasswordResetToken;

import com.securebank.backend.repository.CustomerRepository;
import com.securebank.backend.repository.PasswordResetTokenRepository;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    private final SecureRandom secureRandom = new SecureRandom();

    // Login protection
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_DURATION_MINUTES = 15;

    // Security answer protection
    private static final int MAX_SECURITY_ANSWER_ATTEMPTS = 5;
    private static final int SECURITY_ANSWER_LOCK_DURATION_MINUTES = 15;

    public CustomerService(
            CustomerRepository customerRepository,
            PasswordResetTokenRepository resetTokenRepository) {

        this.customerRepository = customerRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    // Customer Registration - Secure Response
    public CustomerProfileResponse registerCustomer(RegisterRequest request) {

        if (customerRepository.existsByEmail(request.email())) {
            throw new RuntimeException("Email already registered!");
        }

        if (request.securityQuestion() == null ||
                request.securityQuestion().isBlank()) {
            throw new RuntimeException("Please select a security question!");
        }

        if (request.securityAnswer() == null ||
                request.securityAnswer().isBlank()) {
            throw new RuntimeException("Security answer is required!");
        }

        Customer customer = new Customer();

        customer.setFullName(request.fullName());
        customer.setEmail(request.email());
        customer.setPhoneNumber(request.phoneNumber());

        // Hash the customer password
        String encryptedPassword =
                passwordEncoder.encode(request.password());

        customer.setPassword(encryptedPassword);

        customer.setSecurityQuestion(request.securityQuestion());

        // Normalize and hash the security answer
        String normalizedAnswer =
                request.securityAnswer().trim().toLowerCase();

        String encryptedAnswer =
                passwordEncoder.encode(normalizedAnswer);

        customer.setSecurityAnswer(encryptedAnswer);

        // Assign default customer role and status
        customer.setRole("CUSTOMER");
        customer.setStatus("ACTIVE");

        Customer savedCustomer = customerRepository.save(customer);

        // Return only safe customer profile fields
        return new CustomerProfileResponse(
                savedCustomer.getId(),
                savedCustomer.getFullName(),
                savedCustomer.getEmail(),
                savedCustomer.getPhoneNumber()
        );
    }

    // Customer Login with Account Lockout Protection
    @Transactional(noRollbackFor = {
            LoginAttemptException.class,
            AccountLockedException.class
    })
    public Customer loginCustomer(LoginRequest request) {

        Optional<Customer> optionalCustomer =
                customerRepository.findByEmailForUpdate(request.getEmail());

        if (optionalCustomer.isEmpty()) {
            throw new LoginAttemptException(
                    "Invalid email or password!"
            );
        }

        Customer customer = optionalCustomer.get();

        // Reject customers blocked by admin
        if (!"ACTIVE".equalsIgnoreCase(customer.getStatus())) {
            throw new RuntimeException(
                    "Your account has been blocked. Please contact bank support!"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        // Check temporary login lock
        if (customer.getLockTime() != null) {

            LocalDateTime unlockTime =
                    customer.getLockTime()
                            .plusMinutes(LOCK_DURATION_MINUTES);

            if (now.isBefore(unlockTime)) {

                long remainingMillis =
                        Duration.between(now, unlockTime).toMillis();

                long remainingSeconds =
                        (remainingMillis + 999) / 1000;

                throw new AccountLockedException(
                        "Your account is temporarily locked due to multiple failed login attempts.",
                        remainingSeconds
                );
            }

            // Lock period expired
            customer.setFailedLoginAttempts(0);
            customer.setLockTime(null);

            customerRepository.save(customer);
        }

        boolean passwordMatches = passwordEncoder.matches(
                request.getPassword(),
                customer.getPassword()
        );

        if (!passwordMatches) {

            int attempts = customer.getFailedLoginAttempts() + 1;

            customer.setFailedLoginAttempts(attempts);

            if (attempts >= MAX_FAILED_ATTEMPTS) {

                customer.setLockTime(now);

                customerRepository.save(customer);

                long remainingSeconds =
                        LOCK_DURATION_MINUTES * 60L;

                throw new AccountLockedException(
                        "Your account is temporarily locked due to multiple failed login attempts.",
                        remainingSeconds
                );
            }

            customerRepository.save(customer);

            throw new LoginAttemptException(
                    "Invalid email or password!"
            );
        }

        // Successful login
        customer.setFailedLoginAttempts(0);
        customer.setLockTime(null);

        customerRepository.save(customer);

        return customer;
    }

    // Get logged-in customer profile
    public Customer getCustomerProfile(String email) {

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Customer not found!")
                );

        if (!"ACTIVE".equalsIgnoreCase(customer.getStatus())) {
            throw new RuntimeException("Customer account is blocked!");
        }

        return customer;
    }

    // Get secure customer profile response
    public CustomerProfileResponse getCustomerProfileResponse(String email) {

        Customer customer = getCustomerProfile(email);

        return new CustomerProfileResponse(
                customer.getId(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getPhoneNumber()
        );
    }

    // Update logged-in customer profile
    public CustomerProfileResponse updateCustomerProfile(
            String email,
            ProfileUpdateRequest request) {

        Customer customer = getCustomerProfile(email);

        customer.setFullName(request.fullName());
        customer.setPhoneNumber(request.phoneNumber());

        Customer updatedCustomer = customerRepository.save(customer);

        return new CustomerProfileResponse(
                updatedCustomer.getId(),
                updatedCustomer.getFullName(),
                updatedCustomer.getEmail(),
                updatedCustomer.getPhoneNumber()
        );
    }

    // Change Customer Password
    @Transactional
    public void changePassword(
            String email,
            ChangePasswordRequest request) {

        Customer customer = getCustomerProfile(email);

        boolean passwordMatches = passwordEncoder.matches(
                request.currentPassword(),
                customer.getPassword()
        );

        if (!passwordMatches) {
            throw new RuntimeException(
                    "Current password is incorrect!"
            );
        }

        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new RuntimeException(
                    "New password and confirm password do not match!"
            );
        }

        if (passwordEncoder.matches(
                request.newPassword(),
                customer.getPassword())) {

            throw new RuntimeException(
                    "New password must be different from current password!"
            );
        }

        String encryptedPassword =
                passwordEncoder.encode(request.newPassword());

        customer.setPassword(encryptedPassword);

        customerRepository.save(customer);
    }

    // Step 1: Get Security Question
    public ForgotPasswordResponse getSecurityQuestion(String email) {

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Unable to process request!")
                );

        if (!"ACTIVE".equalsIgnoreCase(customer.getStatus()) ||
                customer.getSecurityQuestion() == null) {

            throw new RuntimeException("Unable to process request!");
        }

        return new ForgotPasswordResponse(
                customer.getSecurityQuestion(),
                "Security question retrieved successfully"
        );
    }

    // Step 2: Verify Security Answer with Lockout Protection
    @Transactional(noRollbackFor = SecurityAnswerAttemptException.class)
    public String verifySecurityAnswer(
            VerifySecurityAnswerRequest request) {

        // Retrieve customer with database-level row locking
        Optional<Customer> optionalCustomer =
                customerRepository.findByEmailForUpdate(request.email());

        Customer customer = optionalCustomer.orElseThrow(() ->
                new RuntimeException(
                        "Invalid email or security answer!"
                )
        );

        if (!"ACTIVE".equalsIgnoreCase(customer.getStatus())) {
            throw new RuntimeException(
                    "Your account has been blocked. Please contact bank support!"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        // Check security-answer temporary lock
        if (customer.getSecurityAnswerLockTime() != null) {

            LocalDateTime unlockTime =
                    customer.getSecurityAnswerLockTime()
                            .plusMinutes(
                                    SECURITY_ANSWER_LOCK_DURATION_MINUTES
                            );

            if (now.isBefore(unlockTime)) {

                long remainingMillis =
                        Duration.between(now, unlockTime).toMillis();

                long remainingSeconds =
                        (remainingMillis + 999) / 1000;

                throw new SecurityAnswerAttemptException(
                        "Too many incorrect security answers. "
                        + "Try again later. Remaining seconds: "
                        + remainingSeconds
                );
            }

            // Lock period expired
            customer.setFailedSecurityAnswerAttempts(0);
            customer.setSecurityAnswerLockTime(null);

            customerRepository.save(customer);
        }

        // Normalize submitted answer
        String normalizedAnswer =
                request.securityAnswer().trim().toLowerCase();

        boolean answerMatches = passwordEncoder.matches(
                normalizedAnswer,
                customer.getSecurityAnswer()
        );

        // Incorrect security answer
        if (!answerMatches) {

            int attempts =
                    customer.getFailedSecurityAnswerAttempts() + 1;

            customer.setFailedSecurityAnswerAttempts(attempts);

            if (attempts >= MAX_SECURITY_ANSWER_ATTEMPTS) {

                customer.setSecurityAnswerLockTime(now);

                customerRepository.save(customer);

                throw new SecurityAnswerAttemptException(
                        "Too many incorrect security answers. "
                        + "Account temporarily locked for 15 minutes."
                );
            }

            customerRepository.save(customer);

            throw new SecurityAnswerAttemptException(
                    "Invalid email or security answer!"
            );
        }

        // Successful verification resets failed attempts
        customer.setFailedSecurityAnswerAttempts(0);
        customer.setSecurityAnswerLockTime(null);

        customerRepository.save(customer);

        // Delete previous reset tokens
        resetTokenRepository.deleteByCustomerId(customer.getId());

        // Generate a secure random reset token
        byte[] randomBytes = new byte[32];

        secureRandom.nextBytes(randomBytes);

        String resetToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        PasswordResetToken token = new PasswordResetToken();

        token.setTokenHash(hashToken(resetToken));
        token.setCustomer(customer);
        token.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        token.setUsed(false);

        resetTokenRepository.save(token);

        return resetToken;
    }

    // Step 3: Reset Password
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {

        String hashedToken = hashToken(request.resetToken());

        PasswordResetToken token = resetTokenRepository
                .findByTokenHash(hashedToken)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Invalid or expired reset token!"
                        )
                );

        if (token.isUsed() ||
                !token.getExpiresAt().isAfter(LocalDateTime.now())) {

            throw new RuntimeException(
                    "Invalid or expired reset token!"
            );
        }

        Customer customer = token.getCustomer();

        if (!"ACTIVE".equalsIgnoreCase(customer.getStatus())) {
            throw new RuntimeException(
                    "Your account has been blocked. Please contact bank support!"
            );
        }

        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new RuntimeException(
                    "New password and confirm password do not match!"
            );
        }

        if (passwordEncoder.matches(
                request.newPassword(),
                customer.getPassword())) {

            throw new RuntimeException(
                    "New password must be different from current password!"
            );
        }

        String encryptedPassword =
                passwordEncoder.encode(request.newPassword());

        customer.setPassword(encryptedPassword);

        // Reset login lockout
        customer.setFailedLoginAttempts(0);
        customer.setLockTime(null);

        customerRepository.save(customer);

        // Mark reset token as used
        token.setUsed(true);

        resetTokenRepository.save(token);
    }

    // Hash reset token using SHA-256
    private String hashToken(String token) {

        try {

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(
                            java.nio.charset.StandardCharsets.UTF_8
                    )
            );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException exception) {

            throw new IllegalStateException(
                    "Unable to generate token hash",
                    exception
            );
        }
    }

    // Custom exception for security-answer lockout
    private static class SecurityAnswerAttemptException
            extends RuntimeException {

        public SecurityAnswerAttemptException(String message) {
            super(message);
        }
    }
}
