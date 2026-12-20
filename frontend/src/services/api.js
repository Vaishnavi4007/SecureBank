
const BASE_URL = "http://localhost:8080/api";

// Get JWT authorization headers
export const getAuthHeaders = () => {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Please login again. Authentication token not found."
        );
    }

    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
};

// Common API request function
export const apiRequest = async (url, options = {}) => {
    const response = await fetch(url, options);

    const responseText = await response.text();

    let data = responseText;

    try {
        data = responseText ? JSON.parse(responseText) : null;
    } catch {
        // Keep original response text
    }

    const authorizationHeader =
        options.headers?.Authorization ||
        options.headers?.authorization;

    // Handle expired or invalid JWT
    if (response.status === 401 && authorizationHeader) {
        localStorage.removeItem("token");
        localStorage.removeItem("customer");

        sessionStorage.setItem("sessionExpired", "true");

        window.location.replace("/");

        throw new Error(
            "Your session has expired. Please login again."
        );
    }

    // Handle API errors
    if (!response.ok) {
        const errorMessage =
            data?.message ||
            data?.error ||
            (typeof data === "string" && data) ||
            `Request failed with status ${response.status}`;

        throw new Error(errorMessage);
    }

    return data;
};

// Export BASE_URL
export { BASE_URL };
