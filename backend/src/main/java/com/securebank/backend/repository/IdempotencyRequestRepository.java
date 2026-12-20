
package com.securebank.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.securebank.backend.entity.IdempotencyRequest;

public interface IdempotencyRequestRepository
        extends JpaRepository<IdempotencyRequest, Long> {

    boolean existsByCustomerIdAndIdempotencyKey(
            Long customerId,
            String idempotencyKey
    );
}
