
import { BASE_URL, getAuthHeaders, apiRequest } from "./api";

// Get all accounts of a customer
export const getCustomerAccounts = async (customerId) => {
    return await apiRequest(
        `${BASE_URL}/accounts/customer/${customerId}`,
        {
            method: "GET",
            headers: getAuthHeaders()
        }
    );
};

// Create a new account
export const createAccount = async (customerId, accountType) => {
    return await apiRequest(
        `${BASE_URL}/accounts/create/${customerId}?accountType=${encodeURIComponent(accountType)}`,
        {
            method: "POST",
            headers: getAuthHeaders()
        }
    );
};
