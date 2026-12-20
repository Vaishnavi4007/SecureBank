
import { BASE_URL, getAuthHeaders, apiRequest } from "./api";

// Deposit money
export const depositMoney = async (
    accountId,
    amount,
    idempotencyKey
) => {
    return await apiRequest(
        `${BASE_URL}/transactions/deposit/${accountId}?amount=${encodeURIComponent(amount)}`,
        {
            method: "POST",
            headers: getAuthHeadersWithIdempotency(idempotencyKey)
        }
    );
};

// Withdraw money
export const withdrawMoney = async (
    accountId,
    amount,
    idempotencyKey
) => {
    return await apiRequest(
        `${BASE_URL}/transactions/withdraw/${accountId}?amount=${encodeURIComponent(amount)}`,
        {
            method: "POST",
            headers: getAuthHeadersWithIdempotency(idempotencyKey)
        }
    );
};

// Transfer money
export const transferMoney = async (
    senderAccountId,
    receiverAccountNumber,
    amount,
    idempotencyKey
) => {
    return await apiRequest(
        `${BASE_URL}/transactions/transfer?senderAccountId=${encodeURIComponent(senderAccountId)}&receiverAccountNumber=${encodeURIComponent(receiverAccountNumber)}&amount=${encodeURIComponent(amount)}`,
        {
            method: "POST",
            headers: getAuthHeadersWithIdempotency(idempotencyKey)
        }
    );
};

// Get customer transaction history
export const getCustomerTransactions = async (customerId) => {
    return await apiRequest(
        `${BASE_URL}/transactions/customer/${customerId}`,
        {
            method: "GET",
            headers: getAuthHeaders()
        }
    );
};

// Get JWT headers with idempotency key
const getAuthHeadersWithIdempotency = (idempotencyKey) => {

    if (!idempotencyKey || !idempotencyKey.trim()) {
        throw new Error("Idempotency key is required.");
    }

    return {
        ...getAuthHeaders(),
        "Idempotency-Key": idempotencyKey
    };
};
