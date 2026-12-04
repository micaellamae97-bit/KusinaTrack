
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function Recipes() {
  const [recipes, setRecipes] = useState([]);
  const [foods, setFoods] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [recipeIngredients, setRecipeIngredients] = useState([]);

  const [recipeName, setRecipeName] = useState("");
  const [foodId, setFoodId] = useState("");
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  const [ingredientId, setIngredientId] = useState("");
  const [quantity, setQuantity] = useState("");

  const [editingIngredient, setEditingIngredient] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(null), 3000);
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
      const [recipeData, foodData, ingredientData] = await Promise.all([
        request("/recipes"),
        request("/foods"),
        request("/ingredients"),
      ]);

      setRecipes(recipeData);
      setFoods(foodData);
      setIngredients(ingredientData);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const loadRecipeIngredients = async (recipe) => {
    try {
      const data = await request(`/recipes/${recipe.recipe_id}/ingredients`);
      setRecipeIngredients(data);
      setSelectedRecipe(recipe);
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // ADD RECIPE
  const addRecipe = async (e) => {
    e.preventDefault();

    try {
      const data = await request("/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          food_id: Number(foodId),
          recipe_name: recipeName.trim(),
        }),
      });

      setRecipeName("");
      setFoodId("");

      await loadData();

      const newRecipe = {
        recipe_id: data.recipe_id,
        food_id: Number(foodId),
        food_name: foods.find(
          (food) => Number(food.food_id) === Number(foodId)
        )?.food_name,
        recipe_name: recipeName.trim(),
      };

      await loadRecipeIngredients(newRecipe);
      showToast("Recipe added successfully!");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // ADD INGREDIENT TO RECIPE
  const addIngredient = async (e) => {
    e.preventDefault();

    if (!selectedRecipe) return;

    try {
      await request(`/recipes/${selectedRecipe.recipe_id}/ingredients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredient_id: Number(ingredientId),
          quantity_required: Number(quantity),
        }),
      });

      setIngredientId("");
      setQuantity("");

      await loadRecipeIngredients(selectedRecipe);
      showToast("Ingredient added to recipe!");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // EDIT INGREDIENT QUANTITY
  const updateIngredient = async (e) => {
    e.preventDefault();

    if (
      !editingIngredient ||
      !Number.isFinite(Number(editingIngredient.quantity_required)) ||
      Number(editingIngredient.quantity_required) <= 0
    ) {
      showToast("Please enter a valid quantity.", "error");
      return;
    }

    try {
      await request(
        `/recipes/ingredients/${editingIngredient.recipe_ingredient_id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quantity_required: Number(editingIngredient.quantity_required),
          }),
        }
      );

      setEditingIngredient(null);
      await loadRecipeIngredients(selectedRecipe);
      showToast("Ingredient quantity updated!");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // DELETE INGREDIENT
  const deleteIngredient = async () => {
    if (!deleteTarget) return;

    try {
      await request(
        `/recipes/ingredients/${deleteTarget.recipe_ingredient_id}`,
        { method: "DELETE" }
      );

      setDeleteTarget(null);
      await loadRecipeIngredients(selectedRecipe);
      showToast("Ingredient removed from recipe!");
    } catch (error) {
      setDeleteTarget(null);
      showToast(error.message, "error");
    }
  };

  if (loading) return <p>Loading recipes...</p>;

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
        <h2>Recipes</h2>
        <p>Manage food recipes and their required ingredients.</p>
      </div>

      {/* ADD RECIPE */}
      <form className="food-form" onSubmit={addRecipe}>
        <h3>Add New Recipe</h3>

        <div className="form-grid">
          <input
            type="text"
            placeholder="Recipe Name"
            value={recipeName}
            onChange={(e) => setRecipeName(e.target.value)}
            required
          />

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
        </div>

        <button type="submit" disabled={!foods.length}>
          Add Recipe
        </button>
      </form>

      {/* RECIPE LIST */}
      <div className="content-card">
        <h3>Recipe List</h3>

        {recipes.length === 0 ? (
          <p>No recipes found. Add your first recipe above.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Recipe Name</th>
                <th>Food Item</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {recipes.map((recipe) => (
                <tr key={recipe.recipe_id}>
                  <td>{recipe.recipe_name}</td>
                  <td>{recipe.food_name || "No food item"}</td>
                  <td>
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => loadRecipeIngredients(recipe)}
                    >
                      Manage Ingredients
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* SELECTED RECIPE INGREDIENTS */}
      {selectedRecipe && (
        <div className="content-card">
          <div className="food-page-header">
            <h3>{selectedRecipe.recipe_name}</h3>
            <p>
              Required ingredients for {selectedRecipe.food_name}
            </p>
          </div>

          <form className="food-form" onSubmit={addIngredient}>
            <h3>Add Ingredient</h3>

            <div className="form-grid">
              <select
                value={ingredientId}
                onChange={(e) => setIngredientId(e.target.value)}
                required
              >
                <option value="">Select Ingredient</option>

                {ingredients.map((ingredient) => (
                  <option
                    key={ingredient.ingredient_id}
                    value={ingredient.ingredient_id}
                  >
                    {ingredient.ingredient_name} ({ingredient.unit})
                  </option>
                ))}
              </select>

              <input
                type="number"
                placeholder="Quantity Required"
                min="0.001"
                step="0.001"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>

            <button type="submit" disabled={!ingredients.length}>
              Add Ingredient
            </button>
          </form>

          <h3>Recipe Ingredients</h3>

          {recipeIngredients.length === 0 ? (
            <p>No ingredients added to this recipe yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Ingredient</th>
                  <th>Quantity Required</th>
                  <th>Unit</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {recipeIngredients.map((item) => (
                  <tr key={item.recipe_ingredient_id}>
                    <td>{item.ingredient_name}</td>
                    <td>{item.quantity_required}</td>
                    <td>{item.unit}</td>
                    <td>
                      <button
                        type="button"
                        className="edit-button"
                        onClick={() =>
                          setEditingIngredient({ ...item })
                        }
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => setDeleteTarget(item)}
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
      )}

      {/* EDIT INGREDIENT MODAL */}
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
                <h3>Edit Recipe Ingredient</h3>
                <p>{editingIngredient.ingredient_name}</p>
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
              <label>Quantity Required ({editingIngredient.unit})</label>

              <input
                type="number"
                min="0.001"
                step="0.001"
                value={editingIngredient.quantity_required}
                onChange={(e) =>
                  setEditingIngredient({
                    ...editingIngredient,
                    quantity_required: e.target.value,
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

      {/* DELETE INGREDIENT MODAL */}
      {deleteTarget && (
        <div
          className="modal-overlay"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="modal-content delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Remove Ingredient?</h3>

            <p>
              Are you sure you want to remove{" "}
              <strong>{deleteTarget.ingredient_name}</strong> from this recipe?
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
                Remove Ingredient
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Recipes;
