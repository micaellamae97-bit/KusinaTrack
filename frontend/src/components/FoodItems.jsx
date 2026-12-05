import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const FOOD_CATEGORIES = [
  "Main Dish",
  "Appetizer",
  "Dessert",
  "Snack",
  "Beverage",
  "Soup",
  "Side Dish",
  "Others",
];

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

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");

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
      const data = await apiRequest("/foods");
      setFoods(data);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const filteredFoods = foods
    .filter((food) => {
      const matchesSearch = (food.food_name || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase().trim());

      const matchesCategory =
        categoryFilter === "all" ||
        food.category === categoryFilter;

      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" &&
          Number(food.is_available) === 1) ||
        (availabilityFilter === "unavailable" &&
          Number(food.is_available) === 0);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAvailability
      );
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "name-desc":
          return b.food_name.localeCompare(a.food_name);

        case "price-asc":
          return Number(a.selling_price) -
            Number(b.selling_price);

        case "price-desc":
          return Number(b.selling_price) -
            Number(a.selling_price);

        case "stock-asc":
          return Number(a.prepared_stock) -
            Number(b.prepared_stock);

        case "stock-desc":
          return Number(b.prepared_stock) -
            Number(a.prepared_stock);

        default:
          return a.food_name.localeCompare(b.food_name);
      }
    });

  const resetFilters = () => {
    setSearchTerm("");
    setCategoryFilter("all");
    setAvailabilityFilter("all");
    setSortBy("name-asc");
  };

  const addFood = async (e) => {
    e.preventDefault();

    try {
      await apiRequest("/foods", {
        method: "POST",
        body: JSON.stringify({
          food_name: foodName.trim(),
          category: category,
          selling_price: Number(price),
          prepared_stock: Number(stock),
        }),
      });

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

  const openEditModal = (food) => {
    setEditingFood({
      ...food,
      is_available: Number(food.is_available ?? 1),
    });
  };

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
      await apiRequest(`/foods/${editingFood.food_id}`, {
        method: "PUT",
        body: JSON.stringify({
          food_name: editingFood.food_name.trim(),
          category: editingFood.category.trim(),
          selling_price: Number(editingFood.selling_price),
          prepared_stock: Number(editingFood.prepared_stock),
          is_available: Number(editingFood.is_available),
        }),
      });

      setEditingFood(null);
      await fetchFoods();
      showToast("Food item updated successfully!");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const deleteFood = async () => {
    if (!deleteTarget) return;

    try {
      await apiRequest(`/foods/${deleteTarget.food_id}`, {
        method: "DELETE",
      });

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

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="" disabled>
              Select Category
            </option>

            {FOOD_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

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

      <div className="content-card">
        <h3>Food Inventory</h3>

        {/* Search, Filter, and Sort */}
        <div className="inventory-toolbar">
          <div className="inventory-search">
            <span className="search-icon">⌕</span>
            <input
              type="text"
              placeholder="Search food items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="inventory-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>

            {FOOD_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            className="inventory-filter"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
          >
            <option value="all">All Availability</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>

          <select
            className="inventory-filter sort-filter"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="name-asc">Food Name (A-Z)</option>
            <option value="name-desc">Food Name (Z-A)</option>
            <option value="price-asc">Price (Low-High)</option>
            <option value="price-desc">Price (High-Low)</option>
            <option value="stock-asc">Stock (Low-High)</option>
            <option value="stock-desc">Stock (High-Low)</option>
          </select>

          <button
            type="button"
            className="inventory-reset"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>

        <p className="inventory-result-count">
          Showing <strong>{filteredFoods.length}</strong> of{" "}
          <strong>{foods.length}</strong> food items
        </p>

        {foods.length === 0 ? (
          <p>No food items found.</p>
        ) : filteredFoods.length === 0 ? (
          <p>
            No matching food items found. Try changing your search or filters.
          </p>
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
              {filteredFoods.map((food) => (
                <tr key={food.food_id}>
                  <td>{food.food_name}</td>
                  <td>{food.category}</td>
                  <td>₱{Number(food.selling_price).toFixed(2)}</td>
                  <td>{food.prepared_stock}</td>
                  <td>
                    <span
                      className={`ingredient-status ${
                        Number(food.is_available) === 1
                          ? "good"
                          : "low"
                      }`}
                    >
                      {Number(food.is_available) === 1
                        ? "Available"
                        : "Unavailable"}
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
              <select
                value={editingFood.category || ""}
                onChange={(e) =>
                  setEditingFood({
                    ...editingFood,
                    category: e.target.value,
                  })
                }
                required
              >
                <option value="" disabled>
                  Select Category
                </option>

                {!FOOD_CATEGORIES.includes(editingFood.category) &&
                  editingFood.category && (
                    <option value={editingFood.category}>
                      {editingFood.category}
                    </option>
                  )}

                {FOOD_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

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