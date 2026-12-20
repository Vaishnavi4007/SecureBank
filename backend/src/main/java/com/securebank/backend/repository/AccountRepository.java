
package com.securebank.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.securebank.backend.entity.Account;

public interface AccountRepository extends JpaRepository<Account, Long> {

    // Find accounts belonging to a customer
    List<Account> findByCustomerId(Long customerId);

    // Find an account using its account number
    Optional<Account> findByAccountNumber(String accountNumber);

    // Check whether an account number already exists
    boolean existsByAccountNumber(String accountNumber);

    // Admin: Get all accounts along with customer details
    @EntityGraph(attributePaths = "customer")
    List<Account> findAllByOrderByIdDesc();

    // Lock sender account before updating its balance
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Account a WHERE a.id = :accountId")
    Optional<Account> findByIdForUpdate(
            @Param("accountId") Long accountId
    );

    // Lock receiver account before updating its balance
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Account a WHERE a.accountNumber = :accountNumber")
    Optional<Account> findByAccountNumberForUpdate(
            @Param("accountNumber") String accountNumber
    );
}
