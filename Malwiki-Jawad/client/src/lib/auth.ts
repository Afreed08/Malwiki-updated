export function getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem("auth_token"); // ✅ Changed from "token" to "auth_token"
    return {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

export function getAuthToken(): string | null {
    return localStorage.getItem("auth_token"); // ✅ Changed from "token" to "auth_token"
}

export function setAuthToken(token: string): void {
    localStorage.setItem("auth_token", token); // ✅ Changed from "token" to "auth_token"
}

export function clearAuthToken(): void {
    localStorage.removeItem("auth_token"); // ✅ Changed from "token" to "auth_token"
}