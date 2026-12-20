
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
import com.securebank.backend.dto.ForgotPasswordResponse;
import com.securebank.backend.dto.VerifySecurityAnswerRequest;
import com.securebank.backend.dto.ResetPasswordRequest;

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

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_DURATION_MINUTES = 15;

    public CustomerService(
            CustomerRepository customerRepository,
            PasswordResetTokenRepository resetTokenRepository) {

        this.customerRepository = customerRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    // Customer Registration
    public Customer registerCustomer(Customer customer) {

        if (customerRepository.existsByEmail(customer.getEmail())) {
            throw new RuntimeException("Email already registered!");
        }

        if (customer.getSecurityQuestion() == null ||
                customer.getSecurityQuestion().isBlank()) {
            throw new RuntimeException("Please select a security question!");
        }

        if (customer.getSecurityAnswer() == null ||
                customer.getSecurityAnswer().isBlank()) {
            throw new RuntimeException("Security answer is required!");
        }

        // Never accept ADMIN role from registration
        customer.setRole("CUSTOMER");

        // New customers are ACTIVE
        customer.setStatus("ACTIVE");

        String encryptedPassword =
                passwordEncoder.encode(customer.getPassword());

        customer.setPassword(encryptedPassword);

        String normalizedAnswer =
                customer.getSecurityAnswer().trim().toLowerCase();

        String encryptedAnswer =
                passwordEncoder.encode(normalizedAnswer);

        customer.setSecurityAnswer(encryptedAnswer);

        return customerRepository.save(customer);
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

    // Update logged-in customer profile
    public Customer updateCustomerProfile(
            String email,
            ProfileUpdateRequest request) {

        Customer customer = getCustomerProfile(email);

        customer.setFullName(request.fullName());
        customer.setPhoneNumber(request.phoneNumber());

        return customerRepository.save(customer);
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

    // Step 2: Verify Security Answer
    @Transactional
    public String verifySecurityAnswer(
            VerifySecurityAnswerRequest request) {

        Customer customer = customerRepository
                .findByEmail(request.email())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Invalid email or security answer!"
                        )
                );

        if (!"ACTIVE".equalsIgnoreCase(customer.getStatus())) {
            throw new RuntimeException(
                    "Your account has been blocked. Please contact bank support!"
            );
        }

        String normalizedAnswer =
                request.securityAnswer().trim().toLowerCase();

        boolean answerMatches = passwordEncoder.matches(
                normalizedAnswer,
                customer.getSecurityAnswer()
        );

        if (!answerMatches) {
            throw new RuntimeException(
                    "Invalid email or security answer!"
            );
        }

        resetTokenRepository.deleteByCustomerId(customer.getId());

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
                token.getExpiresAt().isBefore(LocalDateTime.now())) {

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

        customer.setFailedLoginAttempts(0);
        customer.setLockTime(null);

        customerRepository.save(customer);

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
}
