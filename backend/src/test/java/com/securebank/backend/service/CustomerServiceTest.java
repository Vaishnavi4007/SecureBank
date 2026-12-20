
package com.securebank.backend.service;

import com.securebank.backend.dto.LoginRequest;
import com.securebank.backend.entity.Customer;
import com.securebank.backend.repository.CustomerRepository;
import com.securebank.backend.repository.PasswordResetTokenRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CustomerServiceTest {

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private PasswordResetTokenRepository resetTokenRepository;

    private CustomerService customerService;

    private BCryptPasswordEncoder encoder;

    @BeforeEach
    void setUp() {
        customerService = new CustomerService(
                customerRepository,
                resetTokenRepository
        );

        encoder = new BCryptPasswordEncoder();
    }

    // Test 1: Successful customer registration
    @Test
    void testRegisterCustomerSuccessfully() {

        Customer customer = new Customer(
                "Vaishnavi",
                "vaishnavi@gmail.com",
                "9876543210",
                "Password@123"
        );

        customer.setSecurityQuestion("Your favourite color?");
        customer.setSecurityAnswer("Blue");

        when(customerRepository.existsByEmail(customer.getEmail()))
                .thenReturn(false);

        when(customerRepository.save(any(Customer.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Customer result = customerService.registerCustomer(customer);

        assertNotNull(result);
        assertEquals("Vaishnavi", result.getFullName());
        assertEquals("CUSTOMER", result.getRole());
        assertEquals("ACTIVE", result.getStatus());

        assertTrue(encoder.matches(
                "Password@123",
                result.getPassword()
        ));

        assertTrue(encoder.matches(
                "blue",
                result.getSecurityAnswer()
        ));

        verify(customerRepository).save(customer);
    }

    // Test 2: Duplicate email registration
    @Test
    void testRegisterCustomerWithDuplicateEmail() {

        Customer customer = new Customer(
                "Vaishnavi",
                "vaishnavi@gmail.com",
                "9876543210",
                "Password@123"
        );

        when(customerRepository.existsByEmail(customer.getEmail()))
                .thenReturn(true);

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> customerService.registerCustomer(customer)
        );

        assertEquals(
                "Email already registered!",
                exception.getMessage()
        );

        verify(customerRepository, never()).save(any(Customer.class));
    }

    // Test 3: Successful customer login
    @Test
    void testLoginCustomerSuccessfully() {

        Customer customer = new Customer(
                "Vaishnavi",
                "vaishnavi@gmail.com",
                "9876543210",
                encoder.encode("Password@123")
        );

        customer.setFailedLoginAttempts(2);

        LoginRequest request = new LoginRequest(
                "vaishnavi@gmail.com",
                "Password@123"
        );

        when(customerRepository.findByEmailForUpdate(request.getEmail()))
                .thenReturn(Optional.of(customer));

        when(customerRepository.save(any(Customer.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Customer result = customerService.loginCustomer(request);

        assertNotNull(result);
        assertEquals("Vaishnavi", result.getFullName());

        assertEquals(0, result.getFailedLoginAttempts());
        assertNull(result.getLockTime());

        verify(customerRepository).save(customer);
    }

    // Test 4: Login with incorrect password
    @Test
    void testLoginWithIncorrectPassword() {

        Customer customer = new Customer(
                "Vaishnavi",
                "vaishnavi@gmail.com",
                "9876543210",
                encoder.encode("Password@123")
        );

        LoginRequest request = new LoginRequest(
                "vaishnavi@gmail.com",
                "WrongPassword"
        );

        when(customerRepository.findByEmailForUpdate(request.getEmail()))
                .thenReturn(Optional.of(customer));

        when(customerRepository.save(any(Customer.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> customerService.loginCustomer(request)
        );

        assertEquals(
                "Invalid email or password!",
                exception.getMessage()
        );

        assertEquals(1, customer.getFailedLoginAttempts());

        verify(customerRepository).save(customer);
    }

    // Test 5: Account lock after five failed attempts
    @Test
    void testAccountLocksAfterFiveFailedAttempts() {

        Customer customer = new Customer(
                "Vaishnavi",
                "vaishnavi@gmail.com",
                "9876543210",
                encoder.encode("Password@123")
        );

        LoginRequest request = new LoginRequest(
                "vaishnavi@gmail.com",
                "WrongPassword"
        );

        when(customerRepository.findByEmailForUpdate(request.getEmail()))
                .thenReturn(Optional.of(customer));

        when(customerRepository.save(any(Customer.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        for (int i = 1; i <= 4; i++) {

            assertThrows(
                    RuntimeException.class,
                    () -> customerService.loginCustomer(request)
            );

            assertEquals(i, customer.getFailedLoginAttempts());
        }

        assertThrows(
                RuntimeException.class,
                () -> customerService.loginCustomer(request)
        );

        assertEquals(5, customer.getFailedLoginAttempts());
        assertNotNull(customer.getLockTime());

        verify(customerRepository, times(5)).save(customer);
    }

    // Test 6: Login with an unknown email
    @Test
    void testLoginWithUnknownEmail() {

        LoginRequest request = new LoginRequest(
                "unknown@gmail.com",
                "Password@123"
        );

        when(customerRepository.findByEmailForUpdate(request.getEmail()))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> customerService.loginCustomer(request)
        );

        assertEquals(
                "Invalid email or password!",
                exception.getMessage()
        );

        verify(customerRepository, never()).save(any(Customer.class));
    }
        // Test 7: Generate BCrypt hash for admin security answer
    @Test
    void generateAdminSecurityAnswerHash() {

        BCryptPasswordEncoder encoder =
                new BCryptPasswordEncoder();

        String hashedAnswer = encoder.encode("blue");

        System.out.println("ADMIN SECURITY ANSWER HASH:");
        System.out.println(hashedAnswer);
    }
}
