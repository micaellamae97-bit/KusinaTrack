
const express = require("express");
const router = express.Router();
const db = require("../config/db");


// GET all sales with food item names
router.get("/", async (req, res) => {
    try {
        const [sales] = await db.query(
            `SELECT
                s.sale_id,
                s.total_amount,
                s.payment_method,
                s.sale_date,
                GROUP_CONCAT(
                    CONCAT(f.food_name, ' (x', si.quantity, ')')
                    ORDER BY f.food_name
                    SEPARATOR ', '
                ) AS food_items
            FROM sales s
            LEFT JOIN sale_items si ON s.sale_id = si.sale_id
            LEFT JOIN food_items f ON si.food_id = f.food_id
            GROUP BY
                s.sale_id,
                s.total_amount,
                s.payment_method,
                s.sale_date
            ORDER BY s.sale_id DESC`
        );

        res.status(200).json(sales);

    } catch (error) {
        console.error("Get sales error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve sales."
        });
    }
});


// GET sale details
router.get("/:id", async (req, res) => {
    try {
        const [sales] = await db.query(
            "SELECT * FROM sales WHERE sale_id = ?",
            [req.params.id]
        );

        if (sales.length === 0) {
            return res.status(404).json({
                message: "Sale not found."
            });
        }

        const [items] = await db.query(
            `SELECT
                si.sale_item_id,
                si.food_id,
                f.food_name,
                si.quantity,
                si.unit_price,
                si.subtotal
            FROM sale_items si
            JOIN food_items f ON si.food_id = f.food_id
            WHERE si.sale_id = ?`,
            [req.params.id]
        );

        res.status(200).json({
            sale: sales[0],
            items
        });

    } catch (error) {
        console.error("Get sale details error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve sale details."
        });
    }
});

// POST a new sale
router.post("/", async (req, res) => {
    const { payment_method, items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            message: "At least one food item is required."
        });
    }

    if (
        !payment_method ||
        typeof payment_method !== "string" ||
        payment_method.trim() === ""
    ) {
        return res.status(400).json({
            message: "Payment method is required."
        });
    }

    const requestedItems = new Map();

    for (const item of items) {
        if (
            !Number.isInteger(item.food_id) ||
            item.food_id <= 0 ||
            !Number.isInteger(item.quantity) ||
            item.quantity <= 0
        ) {
            return res.status(400).json({
                message: "Each item must have a valid food_id and positive quantity."
            });
        }

        requestedItems.set(
            item.food_id,
            (requestedItems.get(item.food_id) || 0) + item.quantity
        );
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        let totalAmount = 0;
        const saleItems = [];

        // Check food availability and stock
        for (const [foodId, quantity] of requestedItems) {
            const [foods] = await connection.query(
                `SELECT
                    food_id,
                    food_name,
                    selling_price,
                    prepared_stock,
                    is_available
                FROM food_items
                WHERE food_id = ?
                FOR UPDATE`,
                [foodId]
            );

            if (foods.length === 0) {
                throw new Error(`Food item ${foodId} not found.`);
            }

            const food = foods[0];

            if (!food.is_available || food.prepared_stock < quantity) {
                throw new Error(
                    `Not enough stock for ${food.food_name}. Available: ${food.prepared_stock}. Requested: ${quantity}.`
                );
            }

            const unitPrice = Number(food.selling_price);
            const subtotal = Number((unitPrice * quantity).toFixed(2));

            totalAmount += subtotal;

            saleItems.push({
                food_id: food.food_id,
                food_name: food.food_name,
                quantity,
                unit_price: unitPrice,
                subtotal
            });
        }

        totalAmount = Number(totalAmount.toFixed(2));

        // Create sale record
        const [saleResult] = await connection.query(
            `INSERT INTO sales (total_amount, payment_method)
             VALUES (?, ?)`,
            [totalAmount, payment_method.trim()]
        );

        const saleId = saleResult.insertId;

        // Save sale items and deduct prepared stock
        for (const item of saleItems) {
            await connection.query(
                `INSERT INTO sale_items
                 (sale_id, food_id, quantity, unit_price, subtotal)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    saleId,
                    item.food_id,
                    item.quantity,
                    item.unit_price,
                    item.subtotal
                ]
            );

            await connection.query(
                `UPDATE food_items
                 SET prepared_stock = prepared_stock - ?,
                     is_available = CASE
                        WHEN prepared_stock - ? <= 0 THEN 0
                        ELSE 1
                     END
                 WHERE food_id = ?`,
                [item.quantity, item.quantity, item.food_id]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: "Sale recorded successfully!",
            sale_id: saleId,
            total_amount: totalAmount,
            payment_method: payment_method.trim(),
            items: saleItems
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Create sale error:", error.message);

        const isValidationError =
            error.message.includes("not found") ||
            error.message.includes("Not enough stock");

        res.status(isValidationError ? 400 : 500).json({
            message: error.message || "Failed to record sale."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;
