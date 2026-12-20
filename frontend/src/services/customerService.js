
import { BASE_URL, getAuthHeaders, apiRequest } from "./api";

// Change password for logged-in customers
export const changePassword = async (passwordData) => {
    return await apiRequest(
        `${BASE_URL}/customers/change-password`,
        {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(passwordData)
        }
    );
};

// Step 1: Get security question using registered email
export const forgotPassword = async (email) => {
    return await apiRequest(
        `${BASE_URL}/customers/forgot-password`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email })
        }
    );
};

// Step 2: Verify security answer
export const verifySecurityAnswer = async (email, securityAnswer) => {
    return await apiRequest(
        `${BASE_URL}/customers/verify-security-answer`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                securityAnswer
            })
        }
    );
};

// Step 3: Reset password
export const resetPassword = async (
    resetToken,
    newPassword,
    confirmPassword
) => {
    return await apiRequest(
        `${BASE_URL}/customers/reset-password`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                resetToken,
                newPassword,
                confirmPassword
            })
        }
    );
};
