
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { authorizeRoles } = require("../middleware/authMiddleware");

const allRoles = authorizeRoles("admin", "cashier", "inventory_staff");
const inventoryRoles = authorizeRoles("admin", "inventory_staff");

// GET all recipes
router.get("/", allRoles, async (req, res) => {
    try {
        const [recipes] = await db.query(
            `SELECT
                r.recipe_id,
                r.food_id,
                f.food_name,
                r.recipe_name
            FROM recipes r
            LEFT JOIN food_items f
                ON r.food_id = f.food_id
            ORDER BY r.recipe_id DESC`
        );

        res.status(200).json(recipes);

    } catch (error) {
        console.error("Get recipes error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve recipes."
        });
    }
});

// POST a new recipe
router.post("/", inventoryRoles, async (req, res) => {
    try {
        const { food_id, recipe_name } = req.body;

        if (!food_id || !recipe_name || !recipe_name.trim()) {
            return res.status(400).json({
                message: "Food ID and recipe name are required."
            });
        }

        const [foods] = await db.query(
            "SELECT food_id FROM food_items WHERE food_id = ?",
            [food_id]
        );

        if (foods.length === 0) {
            return res.status(404).json({
                message: "Food item not found."
            });
        }

        const [result] = await db.query(
            `INSERT INTO recipes (food_id, recipe_name)
            VALUES (?, ?)`,
            [food_id, recipe_name.trim()]
        );

        res.status(201).json({
            message: "Recipe added successfully!",
            recipe_id: result.insertId
        });

    } catch (error) {
        console.error("Add recipe error:", error.message);

        res.status(500).json({
            message: "Failed to add recipe."
        });
    }
});

// PUT update recipe
router.put("/:id", inventoryRoles, async (req, res) => {
    try {
        const { id } = req.params;
        const { food_id, recipe_name } = req.body;

        if (!food_id || !recipe_name || !recipe_name.trim()) {
            return res.status(400).json({
                message: "Food ID and recipe name are required."
            });
        }

        const [foods] = await db.query(
            "SELECT food_id FROM food_items WHERE food_id = ?",
            [food_id]
        );

        if (foods.length === 0) {
            return res.status(404).json({
                message: "Food item not found."
            });
        }

        const [result] = await db.query(
            `UPDATE recipes
            SET food_id = ?, recipe_name = ?
            WHERE recipe_id = ?`,
            [food_id, recipe_name.trim(), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Recipe not found."
            });
        }

        res.json({
            message: "Recipe updated successfully!"
        });

    } catch (error) {
        console.error("Update recipe error:", error.message);

        res.status(500).json({
            message: "Failed to update recipe."
        });
    }
});

// DELETE recipe
router.delete("/:id", inventoryRoles, async (req, res) => {
    try {
        const { id } = req.params;

        const [recipes] = await db.query(
            "SELECT recipe_id FROM recipes WHERE recipe_id = ?",
            [id]
        );

        if (recipes.length === 0) {
            return res.status(404).json({
                message: "Recipe not found."
            });
        }

        await db.query(
            "DELETE FROM recipe_ingredients WHERE recipe_id = ?",
            [id]
        );

        await db.query(
            "DELETE FROM recipes WHERE recipe_id = ?",
            [id]
        );

        res.json({
            message: "Recipe deleted successfully!"
        });

    } catch (error) {
        console.error("Delete recipe error:", error.message);

        res.status(500).json({
            message: "Failed to delete recipe."
        });
    }
});

// POST ingredients for a recipe
router.post("/:id/ingredients", inventoryRoles, async (req, res) => {
    try {
        const { id } = req.params;
        const { ingredient_id, quantity_required } = req.body;

        if (
            !ingredient_id ||
            quantity_required === undefined ||
            quantity_required === null ||
            quantity_required === ""
        ) {
            return res.status(400).json({
                message: "Ingredient ID and required quantity are required."
            });
        }

        if (
            !Number.isFinite(Number(quantity_required)) ||
            Number(quantity_required) <= 0
        ) {
            return res.status(400).json({
                message: "Quantity required must be greater than zero."
            });
        }

        const [recipes] = await db.query(
            "SELECT recipe_id FROM recipes WHERE recipe_id = ?",
            [id]
        );

        if (recipes.length === 0) {
            return res.status(404).json({
                message: "Recipe not found."
            });
        }

        const [ingredients] = await db.query(
            "SELECT ingredient_id FROM ingredients WHERE ingredient_id = ?",
            [ingredient_id]
        );

        if (ingredients.length === 0) {
            return res.status(404).json({
                message: "Ingredient not found."
            });
        }

        await db.query(
            `INSERT INTO recipe_ingredients
            (recipe_id, ingredient_id, quantity_required)
            VALUES (?, ?, ?)`,
            [id, ingredient_id, Number(quantity_required)]
        );

        res.status(201).json({
            message: "Recipe ingredient added successfully!"
        });

    } catch (error) {
        console.error("Add recipe ingredient error:", error.message);

        res.status(500).json({
            message: "Failed to add recipe ingredient."
        });
    }
});

// GET ingredients of a recipe
router.get("/:id/ingredients", allRoles, async (req, res) => {
    try {
        const { id } = req.params;

        const [ingredients] = await db.query(
            `SELECT
                ri.recipe_ingredient_id,
                ri.recipe_id,
                ri.ingredient_id,
                i.ingredient_name,
                i.unit,
                ri.quantity_required
            FROM recipe_ingredients ri
            JOIN ingredients i
                ON ri.ingredient_id = i.ingredient_id
            WHERE ri.recipe_id = ?
            ORDER BY ri.recipe_ingredient_id ASC`,
            [id]
        );

        res.status(200).json(ingredients);

    } catch (error) {
        console.error("Get recipe ingredients error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve recipe ingredients."
        });
    }
});

// PUT update recipe ingredient
router.put("/ingredients/:id", inventoryRoles, async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity_required } = req.body;

        if (
            quantity_required === undefined ||
            quantity_required === null ||
            quantity_required === "" ||
            !Number.isFinite(Number(quantity_required)) ||
            Number(quantity_required) <= 0
        ) {
            return res.status(400).json({
                message: "Quantity required must be greater than zero."
            });
        }

        const [result] = await db.query(
            `UPDATE recipe_ingredients
            SET quantity_required = ?
            WHERE recipe_ingredient_id = ?`,
            [Number(quantity_required), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Recipe ingredient not found."
            });
        }

        res.json({
            message: "Recipe ingredient updated successfully!"
        });

    } catch (error) {
        console.error("Update recipe ingredient error:", error.message);

        res.status(500).json({
            message: "Failed to update recipe ingredient."
        });
    }
});

// DELETE recipe ingredient
router.delete("/ingredients/:id", inventoryRoles, async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            "DELETE FROM recipe_ingredients WHERE recipe_ingredient_id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Recipe ingredient not found."
            });
        }

        res.json({
            message: "Recipe ingredient deleted successfully!"
        });

    } catch (error) {
        console.error("Delete recipe ingredient error:", error.message);

        res.status(500).json({
            message: "Failed to delete recipe ingredient."
        });
    }
});

module.exports = router;
