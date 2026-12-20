
import { BASE_URL, getAuthHeaders, apiRequest } from "./api";

// Get Admin Dashboard statistics
export const getDashboardStats = async () => {
    return await apiRequest(
        `${BASE_URL}/admin/dashboard/stats`,
        {
            method: "GET",
            headers: getAuthHeaders()
        }
    );
};

// Get all registered customers
export const getAllCustomers = async () => {
    return await apiRequest(
        `${BASE_URL}/admin/customers`,
        {
            method: "GET",
            headers: getAuthHeaders()
        }
    );
};

// Block a customer
export const blockCustomer = async (customerId) => {
    return await apiRequest(
        `${BASE_URL}/admin/customers/${customerId}/block`,
        {
            method: "PUT",
            headers: getAuthHeaders()
        }
    );
};

// Unblock a customer
export const unblockCustomer = async (customerId) => {
    return await apiRequest(
        `${BASE_URL}/admin/customers/${customerId}/unblock`,
        {
            method: "PUT",
            headers: getAuthHeaders()
        }
    );
};
// Get all bank accounts (Admin)
export const getAllAccounts = async () => {
    return await apiRequest(`${BASE_URL}/admin/accounts`, {
        method: "GET",
        headers: getAuthHeaders()
    });
};
// Get all bank transactions (Admin)
export const getAllTransactions = async () => {
    return await apiRequest(`${BASE_URL}/admin/transactions`, {
        method: "GET",
        headers: getAuthHeaders()
    });
};
export const changeAdminPassword = async (passwordData) => {
    return await apiRequest(`${BASE_URL}/admin/change-password`, {
        method: "POST",
        headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json"
        },
        body: JSON.stringify(passwordData)
    });
};