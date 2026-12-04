
import { useEffect, useState } from "react";

function Ingredients() {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [stock, setStock] = useState("");
  const [minimumStock, setMinimumStock] = useState("");

  const [editingIngredient, setEditingIngredient] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [toast, setToast] = useState(null);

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
      const response = await fetch("http://localhost:5000/api/ingredients");
      if (!response.ok) throw new Error("Failed to load ingredients.");

      const data = await response.json();
      setIngredients(data);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const addIngredient = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("http://localhost:5000/api/ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredient_name: name.trim(),
          unit: unit.trim(),
          current_stock: Number(stock),
          minimum_stock: Number(minimumStock),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to add ingredient.");
      }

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
      const response = await fetch(
        `http://localhost:5000/api/ingredients/${editingIngredient.ingredient_id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ingredient_name: editingIngredient.ingredient_name.trim(),
            unit: editingIngredient.unit.trim(),
            current_stock: Number(editingIngredient.current_stock),
            minimum_stock: Number(editingIngredient.minimum_stock),
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update ingredient.");
      }

      setEditingIngredient(null);
      await fetchIngredients();
      showToast("Ingredient updated successfully!");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const deleteIngredient = async () => {
    if (!deleteTarget) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/ingredients/${deleteTarget.ingredient_id}`,
        { method: "DELETE" }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to delete ingredient.");
      }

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
          <button type="button" onClick={() => setToast(null)}>×</button>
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

          <input
            type="text"
            placeholder="Unit (kg, liters, pcs)"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            required
          />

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

        {ingredients.length === 0 ? (
          <p>No ingredients found.</p>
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
              {ingredients.map((ingredient) => {
                const lowStock =
                  Number(ingredient.current_stock) <=
                  Number(ingredient.minimum_stock);

                return (
                  <tr key={ingredient.ingredient_id}>
                    <td>{ingredient.ingredient_name}</td>
                    <td>{ingredient.unit}</td>
                    <td>{ingredient.current_stock}</td>
                    <td>{ingredient.minimum_stock}</td>
                    <td>
                      <span className={`ingredient-status ${lowStock ? "low" : "good"}`}>
                        {lowStock ? "Low Stock" : "In Stock"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="edit-button"
                        onClick={() => openEditModal(ingredient)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => setDeleteTarget(ingredient)}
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

      {editingIngredient && (
        <div className="modal-overlay" onClick={() => setEditingIngredient(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Edit Ingredient</h3>
                <p>Update the ingredient information below.</p>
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
              <input
                type="text"
                value={editingIngredient.unit}
                onChange={(e) =>
                  setEditingIngredient({
                    ...editingIngredient,
                    unit: e.target.value,
                  })
                }
                required
              />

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
                  onClick={() => setEditingIngredient(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="save-button">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-content delete-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Ingredient?</h3>
            <p>
              Are you sure you want to delete <strong>{deleteTarget.ingredient_name}</strong>?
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
