
package com.securebank.backend.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/customers")
public class LoginController {

    // Login endpoint is now handled by CustomerController.
    // This class no longer defines a duplicate endpoint.

}
