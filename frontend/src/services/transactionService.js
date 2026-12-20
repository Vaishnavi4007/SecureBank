
const API_URL = "http://localhost:8080/api/transactions";

// Get JWT authorization headers
const getAuthHeaders = (idempotencyKey = null) => {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Please login again. Authentication token not found."
        );
    }

    const headers = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };

    if (idempotencyKey) {
        headers["Idempotency-Key"] = idempotencyKey;
    }

    return headers;
};

// Read API error response
const getErrorMessage = async (response, defaultMessage) => {
    const data = await response.json().catch(() => null);

    return (
        data?.message ||
        data?.detail ||
        data?.error ||
        defaultMessage
    );
};

// Deposit money
export const depositMoney = async (
    accountId,
    amount,
    idempotencyKey
) => {
    const response = await fetch(
        `${API_URL}/deposit/${accountId}?amount=${encodeURIComponent(amount)}`,
        {
            method: "POST",
            headers: getAuthHeaders(idempotencyKey)
        }
    );

    if (!response.ok) {
        throw new Error(
            await getErrorMessage(
                response,
                "Deposit failed. Please try again."
            )
        );
    }

    return await response.json();
};

// Withdraw money
export const withdrawMoney = async (
    accountId,
    amount,
    idempotencyKey
) => {
    const response = await fetch(
        `${API_URL}/withdraw/${accountId}?amount=${encodeURIComponent(amount)}`,
        {
            method: "POST",
            headers: getAuthHeaders(idempotencyKey)
        }
    );

    if (!response.ok) {
        throw new Error(
            await getErrorMessage(
                response,
                "Withdrawal failed. Please try again."
            )
        );
    }

    return await response.json();
};

// Transfer money
export const transferMoney = async (
    senderAccountId,
    receiverAccountNumber,
    amount,
    idempotencyKey
) => {
    const response = await fetch(
        `${API_URL}/transfer?senderAccountId=${encodeURIComponent(senderAccountId)}&receiverAccountNumber=${encodeURIComponent(receiverAccountNumber)}&amount=${encodeURIComponent(amount)}`,
        {
            method: "POST",
            headers: getAuthHeaders(idempotencyKey)
        }
    );

    const data = await response.text();

    if (!response.ok) {
        throw new Error(
            data || "Money transfer failed. Please try again."
        );
    }

    return data;
};

// Get customer transaction history
export const getCustomerTransactions = async (customerId) => {
    const response = await fetch(
        `${API_URL}/customer/${customerId}`,
        {
            method: "GET",
            headers: getAuthHeaders()
        }
    );

    if (!response.ok) {
        throw new Error("Failed to fetch transaction history");
    }

    return await response.json();
};
