
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function FoodPreparation() {
  const [foods, setFoods] = useState([]);
  const [preparations, setPreparations] = useState([]);
  const [foodId, setFoodId] = useState("");
  const [servings, setServings] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  const request = async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, options);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  const loadData = async () => {
    try {
      const [foodData, preparationData] = await Promise.all([
        request("/foods"),
        request("/preparations"),
      ]);

      setFoods(foodData);
      setPreparations(preparationData);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const prepareFood = async (e) => {
    e.preventDefault();

    if (!foodId || !Number.isInteger(Number(servings)) || Number(servings) <= 0) {
      showToast("Please select a food and enter valid servings.", "error");
      return;
    }

    setConfirmation(true);
  };

  const confirmPreparation = async () => {
    setSubmitting(true);

    try {
      const data = await request("/preparations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          food_id: Number(foodId),
          servings_prepared: Number(servings),
          notes: notes.trim(),
        }),
      });

      setFoodId("");
      setServings("");
      setNotes("");
      setConfirmation(null);

      await loadData();

      const deductions = data.ingredients_deducted || [];

      const deductionText = deductions.length
        ? " Ingredients deducted: " +
          deductions.map((item) =>
            `${item.ingredient_name}: ${item.quantity_deducted} ${item.unit}`
          ).join(", ")
        : "";

      showToast(data.message + deductionText);
    } catch (error) {
      setConfirmation(null);
      showToast(error.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p>Loading food preparations...</p>;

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
        <h2>Food Preparation</h2>
        <p>Record prepared food and automatically deduct ingredients.</p>
      </div>

      {/* PREPARATION FORM */}
      <form className="food-form" onSubmit={prepareFood}>
        <h3>Record New Food Preparation</h3>

        <div className="form-grid">
          <select
            value={foodId}
            onChange={(e) => setFoodId(e.target.value)}
            required
          >
            <option value="">Select Food Item</option>
            {foods.map((food) => (
              <option key={food.food_id} value={food.food_id}>
                {food.food_name}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Number of Servings"
            min="1"
            step="1"
            value={servings}
            onChange={(e) => setServings(e.target.value)}
            required
          />

          <input
            type="text"
            placeholder="Notes (Optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="submit" disabled={submitting}>
          Record Preparation
        </button>
      </form>

      {/* PREPARATION HISTORY */}
      <div className="content-card">
        <h3>Preparation History</h3>

        {preparations.length === 0 ? (
          <p>No food preparations recorded yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Food Item</th>
                <th>Servings Prepared</th>
                <th>Date Prepared</th>
                <th>Notes</th>
              </tr>
            </thead>

            <tbody>
              {preparations.map((item) => (
                <tr key={item.preparation_id}>
                  <td>{item.food_name}</td>
                  <td>{item.servings_prepared}</td>
                  <td>
                    {item.preparation_date
                      ? new Date(item.preparation_date).toLocaleString()
                      : "-"}
                  </td>
                  <td>{item.notes || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* CONFIRMATION MODAL */}
      {confirmation && (
        <div
          className="modal-overlay"
          onClick={() => !submitting && setConfirmation(null)}
        >
          <div
            className="modal-content delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Confirm Food Preparation</h3>

            <p>
              Prepare <strong>{servings}</strong> servings of{" "}
              <strong>
                {foods.find(
                  (food) => Number(food.food_id) === Number(foodId)
                )?.food_name}
              </strong>?
            </p>

            <p>
              Required ingredients will automatically be deducted from your
              inventory.
            </p>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setConfirmation(null)}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="save-button"
                onClick={confirmPreparation}
                disabled={submitting}
              >
                {submitting ? "Processing..." : "Confirm Preparation"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default FoodPreparation;
