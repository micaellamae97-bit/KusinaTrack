
import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const INGREDIENT_UNITS = [
    "kg",
    "g",
    "L",
    "mL",
    "pcs",
    "pack",
    "bottle",
    "can",
    "sachet",
    "dozen",
];

function Ingredients() {
    const [ingredients, setIngredients] = useState([]);
    const [loading, setLoading] = useState(true);

    const [name, setName] = useState("");
    const [unit, setUnit] = useState("");
    const [stock, setStock] = useState("");
    const [minimumStock, setMinimumStock] = useState("");

    const [editingIngredient, setEditingIngredient] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [restockTarget, setRestockTarget] = useState(null);
    const [restockQuantity, setRestockQuantity] = useState("");

    const [toast, setToast] = useState(null);

    // Search, Filter, and Sort
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [unitFilter, setUnitFilter] = useState("all");
    const [sortBy, setSortBy] = useState("name-asc");

    useEffect(() => {
        fetchIngredients();
    }, []);

    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }, [toast]);

    const showToast = (message, type = "success") => {
        setToast({ message, type });
    };

    const fetchIngredients = async () => {
        try {
            const data = await apiRequest("/ingredients");
            setIngredients(data);
        } catch (error) {
            showToast(error.message, "error");
        } finally {
            setLoading(false);
        }
    };

    const getIngredientStatus = (ingredient) => {
        const current = Number(ingredient.current_stock);
        const minimum = Number(ingredient.minimum_stock);

        if (current <= 0) return "out";
        if (current <= minimum) return "low";
        return "good";
    };

    const filteredIngredients = ingredients
        .filter((ingredient) => {
            const matchesSearch = ingredient.ingredient_name
                .toLowerCase()
                .includes(searchTerm.toLowerCase().trim());

            const status = getIngredientStatus(ingredient);

            const matchesStatus =
                statusFilter === "all" || status === statusFilter;

            const matchesUnit =
                unitFilter === "all" || ingredient.unit === unitFilter;

            return matchesSearch && matchesStatus && matchesUnit;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case "name-desc":
                    return b.ingredient_name.localeCompare(
                        a.ingredient_name
                    );

                case "stock-asc":
                    return Number(a.current_stock) -
                        Number(b.current_stock);

                case "stock-desc":
                    return Number(b.current_stock) -
                        Number(a.current_stock);

                case "minimum-asc":
                    return Number(a.minimum_stock) -
                        Number(b.minimum_stock);

                case "minimum-desc":
                    return Number(b.minimum_stock) -
                        Number(a.minimum_stock);

                default:
                    return a.ingredient_name.localeCompare(
                        b.ingredient_name
                    );
            }
        });

    const resetFilters = () => {
        setSearchTerm("");
        setStatusFilter("all");
        setUnitFilter("all");
        setSortBy("name-asc");
    };

    const addIngredient = async (e) => {
        e.preventDefault();

        try {
            await apiRequest("/ingredients", {
                method: "POST",
                body: JSON.stringify({
                    ingredient_name: name.trim(),
                    unit: unit,
                    current_stock: Number(stock),
                    minimum_stock: Number(minimumStock),
                }),
            });

            setName("");
            setUnit("");
            setStock("");
            setMinimumStock("");

            await fetchIngredients();
            showToast("Ingredient added successfully!");
        } catch (error) {
            showToast(error.message, "error");
        }
    };

    const openEditModal = (ingredient) => {
        setEditingIngredient({
            ...ingredient,
            ingredient_name: ingredient.ingredient_name,
            unit: ingredient.unit,
            current_stock: ingredient.current_stock,
            minimum_stock: ingredient.minimum_stock,
        });
    };

    const updateIngredient = async (e) => {
        e.preventDefault();

        if (
            !editingIngredient.ingredient_name.trim() ||
            !editingIngredient.unit.trim() ||
            !Number.isFinite(Number(editingIngredient.current_stock)) ||
            !Number.isFinite(Number(editingIngredient.minimum_stock)) ||
            Number(editingIngredient.current_stock) < 0 ||
            Number(editingIngredient.minimum_stock) < 0
        ) {
            showToast("Please enter valid ingredient details.", "error");
            return;
        }

        try {
            await apiRequest(
                `/ingredients/${editingIngredient.ingredient_id}`,
                {
                    method: "PUT",
                    body: JSON.stringify({
                        ingredient_name:
                            editingIngredient.ingredient_name.trim(),
                        unit: editingIngredient.unit.trim(),
                        current_stock: Number(
                            editingIngredient.current_stock
                        ),
                        minimum_stock: Number(
                            editingIngredient.minimum_stock
                        ),
                    }),
                }
            );

            setEditingIngredient(null);
            await fetchIngredients();
            showToast("Ingredient updated successfully!");
        } catch (error) {
            showToast(error.message, "error");
        }
    };

    const openRestockModal = (ingredient) => {
        setRestockTarget(ingredient);
        setRestockQuantity("");
    };

    const restockIngredient = async (e) => {
        e.preventDefault();

        const quantity = Number(restockQuantity);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            showToast("Please enter a valid restock quantity.", "error");
            return;
        }

        try {
            await apiRequest(
                `/ingredients/${restockTarget.ingredient_id}/restock`,
                {
                    method: "POST",
                    body: JSON.stringify({ quantity }),
                }
            );

            const ingredientName = restockTarget.ingredient_name;

            setRestockTarget(null);
            setRestockQuantity("");

            await fetchIngredients();

            showToast(
                `${ingredientName} restocked successfully! Added ${quantity}.`
            );
        } catch (error) {
            showToast(error.message, "error");
        }
    };

    const deleteIngredient = async () => {
        if (!deleteTarget) return;

        try {
            await apiRequest(
                `/ingredients/${deleteTarget.ingredient_id}`,
                { method: "DELETE" }
            );

            setDeleteTarget(null);
            await fetchIngredients();
            showToast("Ingredient deleted successfully!");
        } catch (error) {
            setDeleteTarget(null);
            showToast(error.message, "error");
        }
    };

    if (loading) return <p>Loading ingredients...</p>;

    return (
        <div className="food-page">

            {toast && (
                <div className={`toast-message ${toast.type}`}>
                    <span className="toast-icon">
                        {toast.type === "success" ? "✓" : "!"}
                    </span>
                    <span>{toast.message}</span>
                    <button
                        type="button"
                        onClick={() => setToast(null)}
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="food-page-header">
                <h2>Ingredients</h2>
                <p>Manage and monitor your raw ingredient inventory.</p>
            </div>

            <form className="food-form" onSubmit={addIngredient}>
                <h3>Add New Ingredient</h3>

                <div className="form-grid">
                    <input
                        type="text"
                        placeholder="Ingredient Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />

                    <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        required
                    >
                        <option value="" disabled>
                            Select Unit
                        </option>

                        {INGREDIENT_UNITS.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>

                    <input
                        type="number"
                        placeholder="Current Stock"
                        min="0"
                        step="0.001"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        required
                    />

                    <input
                        type="number"
                        placeholder="Minimum Stock"
                        min="0"
                        step="0.001"
                        value={minimumStock}
                        onChange={(e) => setMinimumStock(e.target.value)}
                        required
                    />
                </div>

                <button type="submit">Add Ingredient</button>
            </form>

            <div className="content-card">
                <h3>Ingredient Inventory</h3>

                {/* Search, Filter, and Sort */}
                <div
                    className="ingredient-controls"
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "12px",
                        margin: "18px 0",
                        alignItems: "center",
                    }}
                >
                    <input
                        type="text"
                        placeholder="Search ingredient..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ flex: "2", minWidth: "180px" }}
                    />

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        style={{ flex: "1", minWidth: "150px" }}
                    >
                        <option value="all">All Stock Status</option>
                        <option value="good">In Stock</option>
                        <option value="low">Low Stock</option>
                        <option value="out">Out of Stock</option>
                    </select>

                    <select
                        value={unitFilter}
                        onChange={(e) => setUnitFilter(e.target.value)}
                        style={{ flex: "1", minWidth: "130px" }}
                    >
                        <option value="all">All Units</option>
                        {[...new Set(ingredients.map((item) => item.unit))]
                            .sort()
                            .map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                    </select>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        style={{ flex: "1", minWidth: "170px" }}
                    >
                        <option value="name-asc">Name (A-Z)</option>
                        <option value="name-desc">Name (Z-A)</option>
                        <option value="stock-asc">Current Stock (Low-High)</option>
                        <option value="stock-desc">Current Stock (High-Low)</option>
                        <option value="minimum-asc">Minimum Stock (Low-High)</option>
                        <option value="minimum-desc">Minimum Stock (High-Low)</option>
                    </select>

                    <button
                        type="button"
                        className="cancel-button"
                        onClick={resetFilters}
                    >
                        Reset
                    </button>
                </div>

                <p style={{ marginBottom: "12px", fontSize: "13px" }}>
                    Showing {filteredIngredients.length} of {ingredients.length} ingredients
                </p>

                {ingredients.length === 0 ? (
                    <p>No ingredients found.</p>
                ) : filteredIngredients.length === 0 ? (
                    <p>No matching ingredients found. Try changing your search or filters.</p>
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Ingredient</th>
                                <th>Unit</th>
                                <th>Current Stock</th>
                                <th>Minimum Stock</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredIngredients.map((ingredient) => {
                                const status = getIngredientStatus(ingredient);

                                return (
                                    <tr key={ingredient.ingredient_id}>
                                        <td>{ingredient.ingredient_name}</td>
                                        <td>{ingredient.unit}</td>
                                        <td>{ingredient.current_stock}</td>
                                        <td>{ingredient.minimum_stock}</td>

                                        <td>
                                            <span
                                                className={`ingredient-status ${
                                                    status === "out"
                                                        ? "out"
                                                        : status === "low"
                                                        ? "low"
                                                        : "good"
                                                }`}
                                            >
                                                {status === "out"
                                                    ? "Out of Stock"
                                                    : status === "low"
                                                    ? "Low Stock"
                                                    : "In Stock"}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="edit-button"
                                                onClick={() =>
                                                    openRestockModal(ingredient)
                                                }
                                            >
                                                Restock
                                            </button>

                                            <button
                                                type="button"
                                                className="edit-button"
                                                onClick={() =>
                                                    openEditModal(ingredient)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="delete-button"
                                                onClick={() =>
                                                    setDeleteTarget(ingredient)
                                                }
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {restockTarget && (
                <div
                    className="modal-overlay"
                    onClick={() => setRestockTarget(null)}
                >
                    <div
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <div>
                                <h3>Restock Ingredient</h3>
                                <p>
                                    Add new supplies to your ingredient inventory.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="modal-close"
                                onClick={() => setRestockTarget(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="restock-info">
                            <p>
                                <strong>Ingredient:</strong>{" "}
                                {restockTarget.ingredient_name}
                            </p>
                            <p>
                                <strong>Current Stock:</strong>{" "}
                                {restockTarget.current_stock}{" "}
                                {restockTarget.unit}
                            </p>
                            <p>
                                <strong>Minimum Stock:</strong>{" "}
                                {restockTarget.minimum_stock}{" "}
                                {restockTarget.unit}
                            </p>
                        </div>

                        <form onSubmit={restockIngredient}>
                            <label>Quantity to Add</label>

                            <input
                                type="number"
                                min="0.001"
                                step="0.001"
                                placeholder="Enter quantity"
                                value={restockQuantity}
                                onChange={(e) =>
                                    setRestockQuantity(e.target.value)
                                }
                                required
                            />

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() => setRestockTarget(null)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-button"
                                >
                                    Confirm Restock
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {editingIngredient && (
                <div
                    className="modal-overlay"
                    onClick={() => setEditingIngredient(null)}
                >
                    <div
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <div>
                                <h3>Edit Ingredient</h3>
                                <p>
                                    Update the ingredient information below.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="modal-close"
                                onClick={() => setEditingIngredient(null)}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={updateIngredient}>
                            <label>Ingredient Name</label>
                            <input
                                type="text"
                                value={editingIngredient.ingredient_name}
                                onChange={(e) =>
                                    setEditingIngredient({
                                        ...editingIngredient,
                                        ingredient_name: e.target.value,
                                    })
                                }
                                required
                            />

                            <label>Unit</label>
                            <select
                                value={editingIngredient.unit || ""}
                                onChange={(e) =>
                                    setEditingIngredient({
                                        ...editingIngredient,
                                        unit: e.target.value,
                                    })
                                }
                                required
                            >
                                <option value="" disabled>
                                    Select Unit
                                </option>

                                {!INGREDIENT_UNITS.includes(
                                    editingIngredient.unit
                                ) && editingIngredient.unit && (
                                    <option value={editingIngredient.unit}>
                                        {editingIngredient.unit}
                                    </option>
                                )}

                                {INGREDIENT_UNITS.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>

                            <label>Current Stock</label>
                            <input
                                type="number"
                                min="0"
                                step="0.001"
                                value={editingIngredient.current_stock}
                                onChange={(e) =>
                                    setEditingIngredient({
                                        ...editingIngredient,
                                        current_stock: e.target.value,
                                    })
                                }
                                required
                            />

                            <label>Minimum Stock</label>
                            <input
                                type="number"
                                min="0"
                                step="0.001"
                                value={editingIngredient.minimum_stock}
                                onChange={(e) =>
                                    setEditingIngredient({
                                        ...editingIngredient,
                                        minimum_stock: e.target.value,
                                    })
                                }
                                required
                            />

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() =>
                                        setEditingIngredient(null)
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-button"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div
                    className="modal-overlay"
                    onClick={() => setDeleteTarget(null)}
                >
                    <div
                        className="modal-content delete-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3>Delete Ingredient?</h3>

                        <p>
                            Are you sure you want to delete{" "}
                            <strong>{deleteTarget.ingredient_name}</strong>?
                            This action cannot be undone.
                        </p>

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="cancel-button"
                                onClick={() => setDeleteTarget(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="confirm-delete-button"
                                onClick={deleteIngredient}
                            >
                                Delete Ingredient
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Ingredients;
