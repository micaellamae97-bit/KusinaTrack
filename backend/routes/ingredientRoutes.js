
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { authorizeRoles } = require("../middleware/authMiddleware");

// GET all ingredients
router.get(
    "/",
    authorizeRoles("admin", "cashier", "inventory_staff"),
    async (req, res) => {
        try {
            const [ingredients] = await db.query(
                "SELECT * FROM ingredients ORDER BY ingredient_id DESC"
            );

            res.status(200).json(ingredients);
        } catch (error) {
            console.error("Get ingredients error:", error.message);
            res.status(500).json({
                message: "Failed to retrieve ingredients."
            });
        }
    }
);

// POST a new ingredient
router.post(
    "/",
    authorizeRoles("admin", "inventory_staff"),
    async (req, res) => {
        try {
            const {
                ingredient_name,
                unit,
                current_stock,
                minimum_stock
            } = req.body;

            if (!ingredient_name || !ingredient_name.trim()) {
                return res.status(400).json({
                    message: "Ingredient name is required."
                });
            }

            if (!unit || !unit.trim()) {
                return res.status(400).json({
                    message: "Unit is required."
                });
            }

            const stock = current_stock ?? 0;
            const minimum = minimum_stock ?? 0;

            if (
                !Number.isFinite(Number(stock)) ||
                Number(stock) < 0 ||
                !Number.isFinite(Number(minimum)) ||
                Number(minimum) < 0
            ) {
                return res.status(400).json({
                    message: "Stock values must be non-negative numbers."
                });
            }

            const [result] = await db.query(
                `INSERT INTO ingredients
                (ingredient_name, unit, current_stock, minimum_stock)
                VALUES (?, ?, ?, ?)`,
                [
                    ingredient_name.trim(),
                    unit.trim(),
                    Number(stock),
                    Number(minimum)
                ]
            );

            res.status(201).json({
                message: "Ingredient added successfully!",
                ingredient_id: result.insertId
            });
        } catch (error) {
            console.error("Add ingredient error:", error.message);
            res.status(500).json({
                message: "Failed to add ingredient."
            });
        }
    }
);

// RESTOCK ingredient
router.post(
    "/:id/restock",
    authorizeRoles("admin", "inventory_staff"),
    async (req, res) => {
        try {
            const { id } = req.params;
            const { quantity } = req.body;

            if (
                quantity === undefined ||
                quantity === null ||
                quantity === "" ||
                !Number.isFinite(Number(quantity)) ||
                Number(quantity) <= 0
            ) {
                return res.status(400).json({
                    message: "Restock quantity must be greater than zero."
                });
            }

            const connection = await db.getConnection();

            try {
                await connection.beginTransaction();

                const [ingredients] = await connection.query(
                    `SELECT ingredient_id, ingredient_name, current_stock, unit
                    FROM ingredients
                    WHERE ingredient_id = ?
                    FOR UPDATE`,
                    [id]
                );

                if (ingredients.length === 0) {
                    await connection.rollback();

                    return res.status(404).json({
                        message: "Ingredient not found."
                    });
                }

                const ingredient = ingredients[0];
                const newStock =
                    Number(ingredient.current_stock) + Number(quantity);

                await connection.query(
                    `UPDATE ingredients
                    SET current_stock = ?
                    WHERE ingredient_id = ?`,
                    [newStock, id]
                );

                await connection.commit();

                res.status(200).json({
                    message: "Ingredient restocked successfully!",
                    ingredient: ingredient.ingredient_name,
                    quantity_added: Number(quantity),
                    unit: ingredient.unit,
                    new_stock: newStock
                });
            } catch (error) {
                await connection.rollback();
                throw error;
            } finally {
                connection.release();
            }
        } catch (error) {
            console.error("Restock ingredient error:", error.message);

            res.status(500).json({
                message: "Failed to restock ingredient."
            });
        }
    }
);

// PUT update ingredient
router.put(
    "/:id",
    authorizeRoles("admin", "inventory_staff"),
    async (req, res) => {
        try {
            const { id } = req.params;
            const {
                ingredient_name,
                unit,
                current_stock,
                minimum_stock
            } = req.body;

            if (!ingredient_name || !ingredient_name.trim()) {
                return res.status(400).json({
                    message: "Ingredient name is required."
                });
            }

            if (!unit || !unit.trim()) {
                return res.status(400).json({
                    message: "Unit is required."
                });
            }

            if (
                !Number.isFinite(Number(current_stock)) ||
                Number(current_stock) < 0 ||
                !Number.isFinite(Number(minimum_stock)) ||
                Number(minimum_stock) < 0
            ) {
                return res.status(400).json({
                    message: "Stock values must be non-negative numbers."
                });
            }

            const [result] = await db.query(
                `UPDATE ingredients
                SET ingredient_name = ?, unit = ?,
                    current_stock = ?, minimum_stock = ?
                WHERE ingredient_id = ?`,
                [
                    ingredient_name.trim(),
                    unit.trim(),
                    Number(current_stock),
                    Number(minimum_stock),
                    id
                ]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Ingredient not found."
                });
            }

            res.json({
                message: "Ingredient updated successfully!"
            });
        } catch (error) {
            console.error("Update ingredient error:", error.message);
            res.status(500).json({
                message: "Failed to update ingredient."
            });
        }
    }
);

// DELETE ingredient
router.delete(
    "/:id",
    authorizeRoles("admin", "inventory_staff"),
    async (req, res) => {
        try {
            const { id } = req.params;

            const [result] = await db.query(
                "DELETE FROM ingredients WHERE ingredient_id = ?",
                [id]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Ingredient not found."
                });
            }

            res.json({
                message: "Ingredient deleted successfully!"
            });
        } catch (error) {
            console.error("Delete ingredient error:", error.message);
            res.status(500).json({
                message: "Failed to delete ingredient."
            });
        }
    }
);

module.exports = router;
