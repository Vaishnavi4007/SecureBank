
import { BASE_URL, getAuthHeaders, apiRequest } from "./api";

// Get customer accounts
export const getCustomerAccounts = async (customerId) => {
    return await apiRequest(
        `${BASE_URL}/accounts/customer/${customerId}`,
        {
            method: "GET",
            headers: getAuthHeaders()
        }
    );
};
