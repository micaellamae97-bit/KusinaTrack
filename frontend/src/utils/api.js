
const API =
    import.meta.env.VITE_API_URL ||
    "https://kusinatrack-production.up.railway.app/api";

export async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("kusinatrack_token");

    const headers = {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API}${endpoint}`, {
        ...options,
        headers,
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
        localStorage.removeItem("kusinatrack_token");
        localStorage.removeItem("kusinatrack_admin");

        window.dispatchEvent(
            new Event("kusinatrack-session-expired")
        );
    }

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}
