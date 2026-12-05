
import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

function Expenses() {
    const [expenses, setExpenses] = useState([]);

    const [description, setDescription] = useState("");
    const [amount, setAmount] = useState("");
    const [expenseDate, setExpenseDate] = useState(
        new Date().toLocaleDateString("en-CA")
    );

    const [editingExpense, setEditingExpense] = useState(null);
    const [deletingExpense, setDeletingExpense] = useState(null);

    const [showFormModal, setShowFormModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const [toast, setToast] = useState("");
    const [toastType, setToastType] = useState("success");
    const [loading, setLoading] = useState(false);

    const notify = (message, type = "success") => {
        setToast(message);
        setToastType(type);

        setTimeout(() => {
            setToast("");
        }, 3000);
    };

    const loadExpenses = async () => {
        try {
            const data = await apiRequest("/expenses");
            setExpenses(data);
        } catch (error) {
            notify(error.message, "error");
        }
    };

    useEffect(() => {
        loadExpenses();
    }, []);

    const resetForm = () => {
        setDescription("");
        setAmount("");
        setExpenseDate(new Date().toLocaleDateString("en-CA"));
        setEditingExpense(null);
    };

    const openAddModal = () => {
        resetForm();
        setShowFormModal(true);
    };

    const openEditModal = (expense) => {
        setEditingExpense(expense);
        setDescription(expense.description);
        setAmount(expense.amount);
        setExpenseDate(
            new Date(expense.expense_date).toLocaleDateString("en-CA")
        );
        setShowFormModal(true);
    };

    const saveExpense = async (e) => {
        e.preventDefault();

        if (
            !description.trim() ||
            !amount ||
            Number(amount) <= 0 ||
            !expenseDate
        ) {
            notify("Please complete all fields with valid values.", "error");
            return;
        }

        const payload = {
            description: description.trim(),
            amount: Number(amount),
            expense_date: expenseDate,
        };

        try {
            setLoading(true);

            if (editingExpense) {
                await apiRequest(`/expenses/${editingExpense.expense_id}`, {
                    method: "PUT",
                    body: JSON.stringify(payload),
                });

                notify("Expense updated successfully!");
            } else {
                await apiRequest("/expenses", {
                    method: "POST",
                    body: JSON.stringify(payload),
                });

                notify("Expense added successfully!");
            }

            setShowFormModal(false);
            resetForm();
            await loadExpenses();
        } catch (error) {
            notify(error.message, "error");
        } finally {
            setLoading(false);
        }
    };

    const deleteExpense = async () => {
        if (!deletingExpense) return;

        try {
            setLoading(true);

            await apiRequest(`/expenses/${deletingExpense.expense_id}`, {
                method: "DELETE",
            });

            setShowDeleteModal(false);
            setDeletingExpense(null);

            notify("Expense deleted successfully!");
            await loadExpenses();
        } catch (error) {
            notify(error.message, "error");
        } finally {
            setLoading(false);
        }
    };

    const totalExpenses = expenses.reduce(
        (total, expense) => total + Number(expense.amount),
        0
    );

    const formatDate = (date) => {
        const value = String(date).slice(0, 10);
        const [year, month, day] = value.split("-").map(Number);

        return new Date(year, month - 1, day).toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    return (
        <div className="page-container">
            {toast && (
                <div className={`toast-message ${toastType}`}>
                    {toast}
                </div>
            )}

            <div className="page-header">
                <div>
                    <h2>Expense Management</h2>
                    <p>Track and manage your business expenses.</p>
                </div>

                <button className="save-button" onClick={openAddModal}>
                    + Add Expense
                </button>
            </div>

            <div className="content-card expense-summary">
                <div>
                    <p>Total Recorded Expenses</p>
                    <h2>₱{totalExpenses.toFixed(2)}</h2>
                </div>
            </div>

            <div className="content-card">
                <h3>Expense History</h3>

                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Expense ID</th>
                                <th>Description</th>
                                <th>Amount</th>
                                <th>Expense Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {expenses.length > 0 ? (
                                expenses.map((expense) => (
                                    <tr key={expense.expense_id}>
                                        <td>#{expense.expense_id}</td>
                                        <td>{expense.description}</td>
                                        <td>
                                            ₱
                                            {Number(expense.amount).toFixed(2)}
                                        </td>
                                        <td>
                                            {formatDate(expense.expense_date)}
                                        </td>
                                        <td>
                                            <button
                                                className="edit-button"
                                                onClick={() =>
                                                    openEditModal(expense)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="delete-button"
                                                onClick={() => {
                                                    setDeletingExpense(expense);
                                                    setShowDeleteModal(true);
                                                }}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5">
                                        No expenses recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showFormModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>
                                {editingExpense ? "Edit Expense" : "Add Expense"}
                            </h3>

                            <button
                                onClick={() => {
                                    setShowFormModal(false);
                                    resetForm();
                                }}
                            >
                                ×
                            </button>
                        </div>

                        <form className="food-form" onSubmit={saveExpense}>
                            <label>Description</label>
                            <input
                                type="text"
                                placeholder="e.g. Cooking Oil"
                                value={description}
                                onChange={(e) =>
                                    setDescription(e.target.value)
                                }
                                required
                            />

                            <label>Amount (₱)</label>
                            <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Enter amount"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                required
                            />

                            <label>Expense Date</label>
                            <input
                                type="date"
                                value={expenseDate}
                                onChange={(e) =>
                                    setExpenseDate(e.target.value)
                                }
                                required
                            />

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() => {
                                        setShowFormModal(false);
                                        resetForm();
                                    }}
                                    disabled={loading}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-button"
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Saving..."
                                        : editingExpense
                                        ? "Update Expense"
                                        : "Save Expense"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showDeleteModal && deletingExpense && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Delete Expense</h3>

                        <p>
                            Are you sure you want to delete{" "}
                            <strong>{deletingExpense.description}</strong>?
                        </p>

                        <p>This action cannot be undone.</p>

                        <div className="modal-actions">
                            <button
                                className="cancel-button"
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setDeletingExpense(null);
                                }}
                                disabled={loading}
                            >
                                Cancel
                            </button>

                            <button
                                className="confirm-delete-button"
                                onClick={deleteExpense}
                                disabled={loading}
                            >
                                {loading ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Expenses;
