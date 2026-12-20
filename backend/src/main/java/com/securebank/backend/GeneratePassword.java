
package com.securebank.backend;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class GeneratePassword {

    public static void main(String[] args) {

        String password = System.getenv("ADMIN_PASSWORD");

        if (password == null || password.isBlank()) {
            System.out.println("Error: ADMIN_PASSWORD environment variable is not set.");
            return;
        }

        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

        String encodedPassword = encoder.encode(password);

        System.out.println("Encrypted Password: " + encodedPassword);
    }
}
