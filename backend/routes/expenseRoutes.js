
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { authorizeRoles } = require("../middleware/authMiddleware");

const adminOnly = authorizeRoles("admin");

// GET all expenses
router.get("/", adminOnly, async (req, res) => {
    try {
        const [expenses] = await db.query(
            `SELECT
                expense_id,
                description,
                amount,
                expense_date,
                created_at
            FROM expenses
            ORDER BY expense_date DESC, expense_id DESC`
        );

        res.status(200).json(expenses);

    } catch (error) {
        console.error("Get expenses error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve expenses."
        });
    }
});

// POST a new expense
router.post("/", adminOnly, async (req, res) => {
    const { description, amount, expense_date } = req.body;

    if (
        !description ||
        typeof description !== "string" ||
        description.trim() === "" ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0 ||
        !expense_date ||
        !/^\d{4}-\d{2}-\d{2}$/.test(expense_date) ||
        !Number.isFinite(Date.parse(expense_date))
    ) {
        return res.status(400).json({
            message: "Valid description, positive amount, and expense_date (YYYY-MM-DD) are required."
        });
    }

    try {
        const [result] = await db.query(
            `INSERT INTO expenses
             (description, amount, expense_date)
             VALUES (?, ?, ?)`,
            [description.trim(), Number(amount), expense_date]
        );

        res.status(201).json({
            message: "Expense added successfully!",
            expense_id: result.insertId,
            description: description.trim(),
            amount: Number(amount),
            expense_date
        });

    } catch (error) {
        console.error("Add expense error:", error.message);

        res.status(500).json({
            message: "Failed to add expense."
        });
    }
});

// PUT update an expense
router.put("/:id", adminOnly, async (req, res) => {
    const { description, amount, expense_date } = req.body;
    const { id } = req.params;

    if (
        !description ||
        typeof description !== "string" ||
        description.trim() === "" ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0 ||
        !expense_date ||
        !/^\d{4}-\d{2}-\d{2}$/.test(expense_date) ||
        !Number.isFinite(Date.parse(expense_date))
    ) {
        return res.status(400).json({
            message: "Valid description, positive amount, and expense_date (YYYY-MM-DD) are required."
        });
    }

    try {
        const [result] = await db.query(
            `UPDATE expenses
             SET description = ?,
                 amount = ?,
                 expense_date = ?
             WHERE expense_id = ?`,
            [description.trim(), Number(amount), expense_date, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Expense not found."
            });
        }

        res.status(200).json({
            message: "Expense updated successfully!"
        });

    } catch (error) {
        console.error("Update expense error:", error.message);

        res.status(500).json({
            message: "Failed to update expense."
        });
    }
});

// DELETE an expense
router.delete("/:id", adminOnly, async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM expenses WHERE expense_id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Expense not found."
            });
        }

        res.status(200).json({
            message: "Expense deleted successfully!"
        });

    } catch (error) {
        console.error("Delete expense error:", error.message);

        res.status(500).json({
            message: "Failed to delete expense."
        });
    }
});

module.exports = router;
