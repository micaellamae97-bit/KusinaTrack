
import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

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

    const [editingRecipe, setEditingRecipe] = useState(null);
    const [recipeDeleteTarget, setRecipeDeleteTarget] = useState(null);

    const [editingIngredient, setEditingIngredient] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [toast, setToast] = useState(null);
    const [loading, setLoading] = useState(true);

    // Search, Filter, and Sort
    const [searchTerm, setSearchTerm] = useState("");
    const [foodFilter, setFoodFilter] = useState("all");
    const [sortBy, setSortBy] = useState("name-asc");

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

    const loadData = async () => {
        try {
            const [recipeData, foodData, ingredientData] = await Promise.all([
                apiRequest("/recipes"),
                apiRequest("/foods"),
                apiRequest("/ingredients"),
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

    const filteredRecipes = recipes
        .filter((recipe) => {
            const search = searchTerm.toLowerCase().trim();

            const matchesSearch =
                (recipe.recipe_name || "").toLowerCase().includes(search) ||
                (recipe.food_name || "").toLowerCase().includes(search);

            const matchesFood =
                foodFilter === "all" ||
                String(recipe.food_id) === foodFilter;

            return matchesSearch && matchesFood;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case "name-desc":
                    return (b.recipe_name || "").localeCompare(
                        a.recipe_name || ""
                    );

                case "food-asc":
                    return (a.food_name || "").localeCompare(
                        b.food_name || ""
                    );

                case "food-desc":
                    return (b.food_name || "").localeCompare(
                        a.food_name || ""
                    );

                default:
                    return (a.recipe_name || "").localeCompare(
                        b.recipe_name || ""
                    );
            }
        });

    const resetFilters = () => {
        setSearchTerm("");
        setFoodFilter("all");
        setSortBy("name-asc");
    };

    const loadRecipeIngredients = async (recipe) => {
        try {
            const data = await apiRequest(
                `/recipes/${recipe.recipe_id}/ingredients`
            );

            setRecipeIngredients(data);
            setSelectedRecipe(recipe);
        } catch (error) {
            showToast(error.message, "error");
        }
    };

    const addRecipe = async (e) => {
        e.preventDefault();

        try {
            const data = await apiRequest("/recipes", {
                method: "POST",
                body: JSON.stringify({
                    food_id: Number(foodId),
                    recipe_name: recipeName.trim(),
                }),
            });

            const newRecipe = {
                recipe_id: data.recipe_id,
                food_id: Number(foodId),
                food_name: foods.find(
                    (food) => Number(food.food_id) === Number(foodId)
                )?.food_name,
                recipe_name: recipeName.trim(),
            };

            setRecipeName("");
            setFoodId("");

            await loadData();
            await loadRecipeIngredients(newRecipe);

            showToast("Recipe added successfully!");
        } catch (error) {
            showToast(error.message, "error");
        }
    };

    const openEditRecipe = (recipe) => {
        setEditingRecipe({
            ...recipe,
            recipe_name: recipe.recipe_name,
            food_id: String(recipe.food_id),
        });
    };

    const updateRecipe = async (e) => {
        e.preventDefault();

        if (
            !editingRecipe.recipe_name.trim() ||
            !editingRecipe.food_id
        ) {
            showToast("Please complete all recipe details.", "error");
            return;
        }

        try {
            await apiRequest(`/recipes/${editingRecipe.recipe_id}`, {
                method: "PUT",
                body: JSON.stringify({
                    food_id: Number(editingRecipe.food_id),
                    recipe_name: editingRecipe.recipe_name.trim(),
                }),
            });

            const updatedRecipe = {
                ...editingRecipe,
                food_id: Number(editingRecipe.food_id),
                food_name: foods.find(
                    (food) =>
                        Number(food.food_id) ===
                        Number(editingRecipe.food_id)
                )?.food_name,
            };

            setEditingRecipe(null);

            if (
                selectedRecipe &&
                Number(selectedRecipe.recipe_id) ===
                Number(updatedRecipe.recipe_id)
            ) {
                setSelectedRecipe(updatedRecipe);
            }

            await loadData();

            showToast("Recipe updated successfully!");
        } catch (error) {
            showToast(error.message, "error");
        }
    };

    const deleteRecipe = async () => {
        if (!recipeDeleteTarget) return;

        try {
            await apiRequest(
                `/recipes/${recipeDeleteTarget.recipe_id}`,
                { method: "DELETE" }
            );

            if (
                selectedRecipe &&
                Number(selectedRecipe.recipe_id) ===
                Number(recipeDeleteTarget.recipe_id)
            ) {
                setSelectedRecipe(null);
                setRecipeIngredients([]);
            }

            setRecipeDeleteTarget(null);

            await loadData();

            showToast("Recipe deleted successfully!");
        } catch (error) {
            setRecipeDeleteTarget(null);
            showToast(error.message, "error");
        }
    };

    const addIngredient = async (e) => {
        e.preventDefault();

        if (!selectedRecipe) return;

        try {
            await apiRequest(
                `/recipes/${selectedRecipe.recipe_id}/ingredients`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        ingredient_id: Number(ingredientId),
                        quantity_required: Number(quantity),
                    }),
                }
            );

            setIngredientId("");
            setQuantity("");

            await loadRecipeIngredients(selectedRecipe);

            showToast("Ingredient added to recipe!");
        } catch (error) {
            showToast(error.message, "error");
        }
    };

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
            await apiRequest(
                `/recipes/ingredients/${editingIngredient.recipe_ingredient_id}`,
                {
                    method: "PUT",
                    body: JSON.stringify({
                        quantity_required: Number(
                            editingIngredient.quantity_required
                        ),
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

    const deleteIngredient = async () => {
        if (!deleteTarget) return;

        try {
            await apiRequest(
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

                    <button
                        type="button"
                        onClick={() => setToast(null)}
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="food-page-header">
                <h2>Recipes</h2>
                <p>Manage food recipes and their required ingredients.</p>
            </div>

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
                            <option
                                key={food.food_id}
                                value={food.food_id}
                            >
                                {food.food_name}
                            </option>
                        ))}
                    </select>
                </div>

                <button type="submit" disabled={!foods.length}>
                    Add Recipe
                </button>
            </form>

            <div className="content-card">
                <h3>Recipe List</h3>

                {/* Search, Filter, and Sort */}
                <div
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
                        placeholder="Search recipe or food item..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ flex: "2", minWidth: "180px" }}
                    />

                    <select
                        value={foodFilter}
                        onChange={(e) => setFoodFilter(e.target.value)}
                        style={{ flex: "1", minWidth: "150px" }}
                    >
                        <option value="all">All Food Items</option>

                        {foods.map((food) => (
                            <option
                                key={food.food_id}
                                value={String(food.food_id)}
                            >
                                {food.food_name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        style={{ flex: "1", minWidth: "160px" }}
                    >
                        <option value="name-asc">Recipe Name (A-Z)</option>
                        <option value="name-desc">Recipe Name (Z-A)</option>
                        <option value="food-asc">Food Item (A-Z)</option>
                        <option value="food-desc">Food Item (Z-A)</option>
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
                    Showing {filteredRecipes.length} of {recipes.length} recipes
                </p>

                {recipes.length === 0 ? (
                    <p>No recipes found. Add your first recipe above.</p>
                ) : filteredRecipes.length === 0 ? (
                    <p>No matching recipes found. Try changing your search or filters.</p>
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
                            {filteredRecipes.map((recipe) => (
                                <tr key={recipe.recipe_id}>
                                    <td>{recipe.recipe_name}</td>

                                    <td>
                                        {recipe.food_name || "No food item"}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="edit-button"
                                            onClick={() =>
                                                loadRecipeIngredients(recipe)
                                            }
                                        >
                                            Manage Ingredients
                                        </button>

                                        <button
                                            type="button"
                                            className="edit-button"
                                            onClick={() =>
                                                openEditRecipe(recipe)
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="delete-button"
                                            onClick={() =>
                                                setRecipeDeleteTarget(recipe)
                                            }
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
                                onChange={(e) =>
                                    setIngredientId(e.target.value)
                                }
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
                                onChange={(e) =>
                                    setQuantity(e.target.value)
                                }
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={!ingredients.length}
                        >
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
                                                onClick={() =>
                                                    setDeleteTarget(item)
                                                }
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

            {editingRecipe && (
                <div
                    className="modal-overlay"
                    onClick={() => setEditingRecipe(null)}
                >
                    <div
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <div>
                                <h3>Edit Recipe</h3>
                                <p>Update the recipe information below.</p>
                            </div>

                            <button
                                type="button"
                                className="modal-close"
                                onClick={() => setEditingRecipe(null)}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={updateRecipe}>
                            <label>Recipe Name</label>

                            <input
                                type="text"
                                value={editingRecipe.recipe_name}
                                onChange={(e) =>
                                    setEditingRecipe({
                                        ...editingRecipe,
                                        recipe_name: e.target.value,
                                    })
                                }
                                required
                            />

                            <label>Food Item</label>

                            <select
                                value={editingRecipe.food_id}
                                onChange={(e) =>
                                    setEditingRecipe({
                                        ...editingRecipe,
                                        food_id: e.target.value,
                                    })
                                }
                                required
                            >
                                <option value="">Select Food Item</option>

                                {foods.map((food) => (
                                    <option
                                        key={food.food_id}
                                        value={food.food_id}
                                    >
                                        {food.food_name}
                                    </option>
                                ))}
                            </select>

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() => setEditingRecipe(null)}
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

            {recipeDeleteTarget && (
                <div
                    className="modal-overlay"
                    onClick={() => setRecipeDeleteTarget(null)}
                >
                    <div
                        className="modal-content delete-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3>Delete Recipe?</h3>

                        <p>
                            Are you sure you want to delete{" "}
                            <strong>
                                {recipeDeleteTarget.recipe_name}
                            </strong>
                            ? All ingredients linked to this recipe will also
                            be removed.
                        </p>

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="cancel-button"
                                onClick={() => setRecipeDeleteTarget(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="confirm-delete-button"
                                onClick={deleteRecipe}
                            >
                                Delete Recipe
                            </button>
                        </div>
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
                            <label>
                                Quantity Required ({editingIngredient.unit})
                            </label>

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
                        <h3>Remove Ingredient?</h3>

                        <p>
                            Are you sure you want to remove{" "}
                            <strong>{deleteTarget.ingredient_name}</strong>
                            from this recipe?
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
