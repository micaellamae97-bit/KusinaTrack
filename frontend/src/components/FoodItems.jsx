
import { useEffect, useState } from "react";

function FoodItems() {
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  const [foodName, setFoodName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");

  const [editingFood, setEditingFood] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchFoods();
  }, []);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  const fetchFoods = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/foods");

      if (!response.ok) {
        throw new Error("Failed to load food items.");
      }

      const data = await response.json();
      setFoods(data);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // ADD FOOD ITEM
  const addFood = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("http://localhost:5000/api/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          food_name: foodName.trim(),
          category: category.trim(),
          selling_price: Number(price),
          prepared_stock: Number(stock),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add food item.");
      }

      setFoodName("");
      setCategory("");
      setPrice("");
      setStock("");

      await fetchFoods();
      showToast("Food item added successfully!");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // OPEN EDIT MODAL
  const openEditModal = (food) => {
    setEditingFood({
      ...food,
      is_available: Number(food.is_available ?? 1),
    });
  };

  // UPDATE FOOD ITEM
  const updateFood = async (e) => {
    e.preventDefault();

    if (
      !editingFood.food_name.trim() ||
      !editingFood.category.trim() ||
      !Number.isFinite(Number(editingFood.selling_price)) ||
      !Number.isInteger(Number(editingFood.prepared_stock)) ||
      Number(editingFood.selling_price) <= 0 ||
      Number(editingFood.prepared_stock) < 0 ||
      ![0, 1].includes(Number(editingFood.is_available))
    ) {
      showToast("Please enter valid food details.", "error");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/foods/${editingFood.food_id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            food_name: editingFood.food_name.trim(),
            category: editingFood.category.trim(),
            selling_price: Number(editingFood.selling_price),
            prepared_stock: Number(editingFood.prepared_stock),
            is_available: Number(editingFood.is_available),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update food item.");
      }

      setEditingFood(null);
      await fetchFoods();
      showToast("Food item updated successfully!");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // DELETE FOOD ITEM
  const deleteFood = async () => {
    if (!deleteTarget) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/foods/${deleteTarget.food_id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete food item.");
      }

      setDeleteTarget(null);
      await fetchFoods();
      showToast("Food item deleted successfully!");
    } catch (error) {
      setDeleteTarget(null);
      showToast(error.message, "error");
    }
  };

  if (loading) return <p>Loading food items...</p>;

  return (
    <div className="food-page">

      {toast && (
        <div className={`toast-message ${toast.type}`}>
          <span className="toast-icon">
            {toast.type === "success" ? "✓" : "!"}
          </span>
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}

      <div className="food-page-header">
        <h2>Food Items</h2>
        <p>Manage your karinderya food products.</p>
      </div>

      {/* ADD FOOD FORM */}
      <form className="food-form" onSubmit={addFood}>
        <h3>Add New Food Item</h3>

        <div className="form-grid">
          <input
            type="text"
            placeholder="Food Name"
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
            required
          />

          <input
            type="text"
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          />

          <input
            type="number"
            placeholder="Selling Price"
            min="0.01"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />

          <input
            type="number"
            placeholder="Prepared Stock"
            min="0"
            step="1"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            required
          />
        </div>

        <button type="submit">Add Food Item</button>
      </form>

      {/* FOOD INVENTORY TABLE */}
      <div className="content-card">
        <h3>Food Inventory</h3>

        {foods.length === 0 ? (
          <p>No food items found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Food Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {foods.map((food) => (
                <tr key={food.food_id}>
                  <td>{food.food_name}</td>
                  <td>{food.category}</td>
                  <td>
                    ₱{Number(food.selling_price).toFixed(2)}
                  </td>
                  <td>{food.prepared_stock}</td>
                  <td>
                    <span
                      className={`ingredient-status ${
                        food.is_available ? "good" : "low"
                      }`}
                    >
                      {food.is_available ? "Available" : "Unavailable"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => openEditModal(food)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => setDeleteTarget(food)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* EDIT FOOD MODAL */}
      {editingFood && (
        <div
          className="modal-overlay"
          onClick={() => setEditingFood(null)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3>Edit Food Item</h3>
                <p>Update the food product information below.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setEditingFood(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={updateFood}>
              <label>Food Name</label>
              <input
                type="text"
                value={editingFood.food_name}
                onChange={(e) =>
                  setEditingFood({
                    ...editingFood,
                    food_name: e.target.value,
                  })
                }
                required
              />

              <label>Category</label>
              <input
                type="text"
                value={editingFood.category || ""}
                onChange={(e) =>
                  setEditingFood({
                    ...editingFood,
                    category: e.target.value,
                  })
                }
                required
              />

              <label>Selling Price</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={editingFood.selling_price}
                onChange={(e) =>
                  setEditingFood({
                    ...editingFood,
                    selling_price: e.target.value,
                  })
                }
                required
              />

              <label>Prepared Stock</label>
              <input
                type="number"
                min="0"
                step="1"
                value={editingFood.prepared_stock}
                onChange={(e) =>
                  setEditingFood({
                    ...editingFood,
                    prepared_stock: e.target.value,
                  })
                }
                required
              />

              <label>Availability</label>
              <select
                value={editingFood.is_available}
                onChange={(e) =>
                  setEditingFood({
                    ...editingFood,
                    is_available: Number(e.target.value),
                  })
                }
              >
                <option value={1}>Available</option>
                <option value={0}>Not Available</option>
              </select>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setEditingFood(null)}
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

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="modal-overlay"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="modal-content delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Delete Food Item?</h3>

            <p>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.food_name}</strong>?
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
                onClick={deleteFood}
              >
                Delete Food Item
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default FoodItems;
