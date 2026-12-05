
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { authorizeRoles } = require("../middleware/authMiddleware");

const inventoryRoles = authorizeRoles("admin", "inventory_staff");

// GET all food preparations
router.get("/", inventoryRoles, async (req, res) => {
    try {
        const [preparations] = await db.query(
            `SELECT
                p.preparation_id,
                p.food_id,
                f.food_name,
                p.servings_prepared,
                p.preparation_date,
                p.notes
            FROM food_preparations p
            JOIN food_items f ON p.food_id = f.food_id
            ORDER BY p.preparation_id DESC`
        );

        res.status(200).json(preparations);

    } catch (error) {
        console.error("Get preparations error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve food preparations."
        });
    }
});

// POST a new food preparation
router.post("/", inventoryRoles, async (req, res) => {
    const { food_id, servings_prepared, notes } = req.body;

    if (!food_id || !Number.isInteger(servings_prepared) || servings_prepared <= 0) {
        return res.status(400).json({
            message: "Valid food_id and servings_prepared are required."
        });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // Check if food exists
        const [foods] = await connection.query(
            "SELECT food_id, food_name FROM food_items WHERE food_id = ? FOR UPDATE",
            [food_id]
        );

        if (foods.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Food item not found."
            });
        }

        // Get the recipe
        const [recipes] = await connection.query(
            "SELECT recipe_id FROM recipes WHERE food_id = ?",
            [food_id]
        );

        if (recipes.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                message: "No recipe found for this food item."
            });
        }

        const recipe_id = recipes[0].recipe_id;

        // Get recipe ingredients
        const [recipeIngredients] = await connection.query(
            `SELECT
                ri.ingredient_id,
                ri.quantity_required,
                i.ingredient_name,
                i.current_stock,
                i.unit
            FROM recipe_ingredients ri
            JOIN ingredients i ON ri.ingredient_id = i.ingredient_id
            WHERE ri.recipe_id = ?
            ORDER BY ri.ingredient_id
            FOR UPDATE`,
            [recipe_id]
        );

        if (recipeIngredients.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                message: "No ingredients found in this recipe."
            });
        }

        // Check if ingredients have enough stock
        for (const ingredient of recipeIngredients) {
            const requiredQuantity =
                Number(ingredient.quantity_required) * servings_prepared;

            if (Number(ingredient.current_stock) < requiredQuantity) {
                await connection.rollback();

                return res.status(400).json({
                    message: `Not enough ${ingredient.ingredient_name}. Required: ${requiredQuantity} ${ingredient.unit}, Available: ${ingredient.current_stock} ${ingredient.unit}.`
                });
            }
        }

        // Deduct ingredient stocks
        for (const ingredient of recipeIngredients) {
            const requiredQuantity =
                Number(ingredient.quantity_required) * servings_prepared;

            await connection.query(
                `UPDATE ingredients
                 SET current_stock = current_stock - ?
                 WHERE ingredient_id = ?`,
                [requiredQuantity, ingredient.ingredient_id]
            );
        }

        // Add prepared servings to food stock
        await connection.query(
            `UPDATE food_items
             SET prepared_stock = prepared_stock + ?,
                 is_available = 1
             WHERE food_id = ?`,
            [servings_prepared, food_id]
        );

        // Record food preparation
        const [result] = await connection.query(
            `INSERT INTO food_preparations
             (food_id, servings_prepared, notes)
             VALUES (?, ?, ?)`,
            [food_id, servings_prepared, notes || null]
        );

        await connection.commit();

        res.status(201).json({
            message: "Food preparation recorded successfully!",
            preparation_id: result.insertId,
            food_name: foods[0].food_name,
            servings_prepared,
            ingredients_deducted: recipeIngredients.map(ingredient => ({
                ingredient_name: ingredient.ingredient_name,
                quantity_deducted:
                    Number(ingredient.quantity_required) * servings_prepared,
                unit: ingredient.unit
            }))
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Food preparation error:", error.message);

        res.status(500).json({
            message: "Failed to record food preparation."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;
