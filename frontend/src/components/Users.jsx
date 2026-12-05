
import { useEffect, useState } from "react";

const API =
    import.meta.env.VITE_API_URL ||
    "https://kusinatrack-production.up.railway.app/api";

function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("cashier");
    const [toast, setToast] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const request = async (url, options = {}) => {
        const token = localStorage.getItem("kusinatrack_token");

        const response = await fetch(`${API}${url}`, {
            ...options,
            headers: {
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                Authorization: `Bearer ${token}`,
                ...options.headers,
            },
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
    };

    const loadUsers = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await request("/users");

            setUsers(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const openAddModal = () => {
        setEditingUser(null);
        setUsername("");
        setPassword("");
        setRole("cashier");
        setError("");
        setModalOpen(true);
    };

    const openEditModal = (user) => {
        setEditingUser(user);
        setUsername(user.username);
        setPassword("");
        setRole(user.role);
        setError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingUser(null);
        setError("");
    };

    const showToast = (message) => {
        setToast(message);
        window.setTimeout(() => setToast(""), 3000);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!username.trim()) {
            setError("Please enter a username.");
            return;
        }

        if (!editingUser && password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        if (editingUser && password && password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            const body = {
                username: username.trim(),
                role,
            };

            if (password) {
                body.password = password;
            }

            if (editingUser) {
                await request(`/users/${editingUser.user_id}`, {
                    method: "PUT",
                    body: JSON.stringify(body),
                });

                showToast("User updated successfully.");
            } else {
                await request("/users", {
                    method: "POST",
                    body: JSON.stringify(body),
                });

                showToast("User created successfully.");
            }

            closeModal();
            await loadUsers();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const toggleStatus = async (user) => {
        try {
            await request(`/users/${user.user_id}/status`, {
                method: "PATCH",
                body: JSON.stringify({
                    is_active: user.is_active ? 0 : 1,
                }),
            });

            showToast(
                user.is_active
                    ? "User account deactivated."
                    : "User account activated."
            );

            await loadUsers();
        } catch (err) {
            setError(err.message);
        }
    };

    const buttonStyle = {
        border: "none",
        borderRadius: "8px",
        padding: "10px 16px",
        cursor: "pointer",
        fontWeight: "600",
    };

    return (
        <section className="content-card">
            <div className="section-heading">
                <div>
                    <h2>User Management</h2>
                    <p>Manage Cashier and Inventory Staff accounts</p>
                </div>

                <button
                    className="new-sale-button"
                    onClick={openAddModal}
                >
                    + Add User
                </button>
            </div>

            {toast && (
                <div style={{
                    background: "#eee8ff",
                    color: "#6034c7",
                    padding: "12px",
                    borderRadius: "8px",
                    marginBottom: "15px",
                }}>
                    {toast}
                </div>
            )}

            {error && !modalOpen && (
                <p style={{ color: "#d93636", marginBottom: "15px" }}>
                    {error}
                </p>
            )}

            {loading ? (
                <p>Loading users...</p>
            ) : users.length === 0 ? (
                <p>No user accounts found.</p>
            ) : (
                <div style={{ overflowX: "auto" }}>
                    <table>
                        <thead>
                            <tr>
                                <th>Username</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {users.map((user) => (
                                <tr key={user.user_id}>
                                    <td>{user.username}</td>
                                    <td>
                                        {user.role === "cashier"
                                            ? "Cashier"
                                            : "Inventory Staff"}
                                    </td>
                                    <td>
                                        <span className="status">
                                            {user.is_active
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{
                                            display: "flex",
                                            gap: "8px",
                                            flexWrap: "wrap",
                                        }}>
                                            <button
                                                style={{
                                                    ...buttonStyle,
                                                    background: "#eee8ff",
                                                    color: "#6034c7",
                                                }}
                                                onClick={() => openEditModal(user)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                style={{
                                                    ...buttonStyle,
                                                    background: user.is_active
                                                        ? "#ffe8e8"
                                                        : "#e5f7eb",
                                                    color: user.is_active
                                                        ? "#c03939"
                                                        : "#21834a",
                                                }}
                                                onClick={() => toggleStatus(user)}
                                            >
                                                {user.is_active
                                                    ? "Deactivate"
                                                    : "Activate"}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {modalOpen && (
                <div
                    onClick={(e) => {
                        if (e.target === e.currentTarget) closeModal();
                    }}
                    style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(25, 18, 45, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "20px",
                        zIndex: 1000,
                    }}
                >
                    <div style={{
                        background: "#fff",
                        width: "100%",
                        maxWidth: "450px",
                        padding: "28px",
                        borderRadius: "16px",
                        boxShadow: "0 15px 50px rgba(0,0,0,0.18)",
                    }}>
                        <h2 style={{ marginBottom: "6px" }}>
                            {editingUser ? "Edit User" : "Add New User"}
                        </h2>

                        <p style={{ color: "#777", marginBottom: "22px" }}>
                            {editingUser
                                ? "Update the account details."
                                : "Create a staff account."}
                        </p>

                        <form onSubmit={handleSubmit}>
                            <label>Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter username"
                                required
                                style={{
                                    display: "block",
                                    width: "100%",
                                    padding: "11px",
                                    margin: "8px 0 16px",
                                    border: "1px solid #ddd",
                                    borderRadius: "8px",
                                }}
                            />

                            <label>
                                Password {editingUser && "(leave blank to keep current)"}
                            </label>

                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={editingUser
                                    ? "Enter new password (optional)"
                                    : "At least 8 characters"}
                                required={!editingUser}
                                style={{
                                    display: "block",
                                    width: "100%",
                                    padding: "11px",
                                    margin: "8px 0 16px",
                                    border: "1px solid #ddd",
                                    borderRadius: "8px",
                                }}
                            />

                            <label>Role</label>
                            <select
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                style={{
                                    display: "block",
                                    width: "100%",
                                    padding: "11px",
                                    margin: "8px 0 16px",
                                    border: "1px solid #ddd",
                                    borderRadius: "8px",
                                    background: "#fff",
                                }}
                            >
                                <option value="cashier">Cashier</option>
                                <option value="inventory_staff">
                                    Inventory Staff
                                </option>
                            </select>

                            {error && (
                                <p style={{
                                    color: "#d93636",
                                    marginBottom: "15px",
                                }}>
                                    {error}
                                </p>
                            )}

                            <div style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                gap: "10px",
                                marginTop: "20px",
                            }}>
                                <button
                                    type="button"
                                    style={{
                                        ...buttonStyle,
                                        background: "#eee",
                                        color: "#444",
                                    }}
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{
                                        ...buttonStyle,
                                        background: "#7651db",
                                        color: "#fff",
                                        opacity: saving ? 0.7 : 1,
                                    }}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingUser
                                            ? "Save Changes"
                                            : "Create User"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}

export default Users;
