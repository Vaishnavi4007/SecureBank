
package com.securebank.backend.service;

public class LoginAttemptException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public LoginAttemptException(String message) {
        super(message);
    }
}
