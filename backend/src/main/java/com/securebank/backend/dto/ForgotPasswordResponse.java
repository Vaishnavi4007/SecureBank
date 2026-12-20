package com.securebank.backend.dto;

public record ForgotPasswordResponse(
    String securityQuestion,
    String message
) {}