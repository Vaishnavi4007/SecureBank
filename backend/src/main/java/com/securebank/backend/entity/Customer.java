
package com.securebank.backend.entity;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

@Entity
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Full name is required")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    private String email;

    @NotBlank(message = "Phone number is required")
    @Pattern(
        regexp = "^[0-9]{10}$",
        message = "Phone number must contain exactly 10 digits"
    )
    private String phoneNumber;

    @NotBlank(message = "Password is required")
    @Size(
        min = 8,
        message = "Password must contain at least 8 characters"
    )
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    // Security question for password recovery
    @Column(length = 255)
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String securityQuestion;

    // BCrypt-hashed security answer
    @Column(length = 255)
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String securityAnswer;

    // Login security fields
    @Column(nullable = false)
    private int failedLoginAttempts = 0;

    private LocalDateTime lockTime;

    // Security answer protection fields
    @Column(nullable = false)
    private int failedSecurityAnswerAttempts = 0;

    private LocalDateTime securityAnswerLockTime;

    // User role
    @Column(nullable = false, length = 20)
    private String role = "CUSTOMER";

    // Customer status: ACTIVE or BLOCKED
    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    // Default constructor
    public Customer() {
    }

    // Parameterized constructor
    public Customer(
            String fullName,
            String email,
            String phoneNumber,
            String password) {

        this.fullName = fullName;
        this.email = email;
        this.phoneNumber = phoneNumber;
        this.password = password;
        this.role = "CUSTOMER";
        this.status = "ACTIVE";
    }

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getSecurityQuestion() {
        return securityQuestion;
    }

    public void setSecurityQuestion(String securityQuestion) {
        this.securityQuestion = securityQuestion;
    }

    public String getSecurityAnswer() {
        return securityAnswer;
    }

    public void setSecurityAnswer(String securityAnswer) {
        this.securityAnswer = securityAnswer;
    }

    // Login security getters and setters

    public int getFailedLoginAttempts() {
        return failedLoginAttempts;
    }

    public void setFailedLoginAttempts(int failedLoginAttempts) {
        this.failedLoginAttempts = failedLoginAttempts;
    }

    public LocalDateTime getLockTime() {
        return lockTime;
    }

    public void setLockTime(LocalDateTime lockTime) {
        this.lockTime = lockTime;
    }

    // Security answer protection getters and setters

    public int getFailedSecurityAnswerAttempts() {
        return failedSecurityAnswerAttempts;
    }

    public void setFailedSecurityAnswerAttempts(
            int failedSecurityAnswerAttempts) {
        this.failedSecurityAnswerAttempts = failedSecurityAnswerAttempts;
    }

    public LocalDateTime getSecurityAnswerLockTime() {
        return securityAnswerLockTime;
    }

    public void setSecurityAnswerLockTime(
            LocalDateTime securityAnswerLockTime) {
        this.securityAnswerLockTime = securityAnswerLockTime;
    }

    // Role getters and setters

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    // Status getters and setters

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
