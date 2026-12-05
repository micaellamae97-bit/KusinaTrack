
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { authorizeRoles } = require("../middleware/authMiddleware");

// GET all food items
router.get(
    "/",
    authorizeRoles("admin", "cashier", "inventory_staff"),
    async (req, res) => {
        try {
            const [foods] = await db.query(
                "SELECT * FROM food_items ORDER BY food_id DESC"
            );

            res.status(200).json(foods);
        } catch (error) {
            console.error("Get food items error:", error.message);
            res.status(500).json({
                message: "Failed to retrieve food items."
            });
        }
    }
);

// POST a new food item
router.post(
    "/",
    authorizeRoles("admin", "inventory_staff"),
    async (req, res) => {
        try {
            const {
                food_name,
                category,
                selling_price,
                prepared_stock,
                is_available
            } = req.body;

            if (!food_name || !food_name.trim()) {
                return res.status(400).json({
                    message: "Food name is required."
                });
            }

            if (
                selling_price === undefined ||
                selling_price === null ||
                selling_price === "" ||
                !Number.isFinite(Number(selling_price)) ||
                Number(selling_price) < 0
            ) {
                return res.status(400).json({
                    message: "Please provide a valid selling price."
                });
            }

            const stock = prepared_stock ?? 0;
            const availability = is_available ?? 1;

            if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
                return res.status(400).json({
                    message: "Prepared stock must be a non-negative whole number."
                });
            }

            if (![0, 1, false, true].includes(availability)) {
                return res.status(400).json({
                    message: "Availability must be 0 or 1."
                });
            }

            const [result] = await db.query(
                `INSERT INTO food_items
                (food_name, category, selling_price, prepared_stock, is_available)
                VALUES (?, ?, ?, ?, ?)`,
                [
                    food_name.trim(),
                    category || null,
                    selling_price,
                    Number(stock),
                    Number(availability)
                ]
            );

            res.status(201).json({
                message: "Food item added successfully!",
                food_id: result.insertId
            });

        } catch (error) {
            console.error("Add food item error:", error.message);
            res.status(500).json({
                message: "Failed to add food item."
            });
        }
    }
);

// PUT update food item
router.put(
    "/:id",
    authorizeRoles("admin", "inventory_staff"),
    async (req, res) => {
        try {
            const { id } = req.params;
            const {
                food_name,
                category,
                selling_price,
                prepared_stock,
                is_available
            } = req.body;

            if (!food_name || !food_name.trim()) {
                return res.status(400).json({
                    message: "Food name is required."
                });
            }

            if (
                selling_price === undefined ||
                selling_price === null ||
                selling_price === "" ||
                !Number.isFinite(Number(selling_price)) ||
                Number(selling_price) < 0
            ) {
                return res.status(400).json({
                    message: "Please provide a valid selling price."
                });
            }

            if (
                !Number.isInteger(Number(prepared_stock)) ||
                Number(prepared_stock) < 0
            ) {
                return res.status(400).json({
                    message: "Prepared stock must be a non-negative whole number."
                });
            }

            if (![0, 1, false, true].includes(is_available)) {
                return res.status(400).json({
                    message: "Availability must be 0 or 1."
                });
            }

            const [result] = await db.query(
                `UPDATE food_items
                SET food_name = ?, category = ?, selling_price = ?,
                    prepared_stock = ?, is_available = ?
                WHERE food_id = ?`,
                [
                    food_name.trim(),
                    category || null,
                    selling_price,
                    Number(prepared_stock),
                    Number(is_available),
                    id
                ]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Food item not found."
                });
            }

            res.json({
                message: "Food item updated successfully!"
            });

        } catch (error) {
            console.error("Update food item error:", error.message);
            res.status(500).json({
                message: "Failed to update food item."
            });
        }
    }
);

// DELETE food item
router.delete(
    "/:id",
    authorizeRoles("admin", "inventory_staff"),
    async (req, res) => {
        try {
            const { id } = req.params;

            const [result] = await db.query(
                "DELETE FROM food_items WHERE food_id = ?",
                [id]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Food item not found."
                });
            }

            res.json({
                message: "Food item deleted successfully!"
            });

        } catch (error) {
            console.error("Delete food item error:", error.message);
            res.status(500).json({
                message: "Failed to delete food item."
            });
        }
    }
);

module.exports = router;
