
package com.securebank.backend.service;

public class AccountLockedException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final long remainingSeconds;

    public AccountLockedException(
            String message,
            long remainingSeconds) {

        super(message);
        this.remainingSeconds = remainingSeconds;
    }

    public long getRemainingSeconds() {
        return remainingSeconds;
    }
}
