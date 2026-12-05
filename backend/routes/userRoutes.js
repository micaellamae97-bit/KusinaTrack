
const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { authorizeRoles } = require("../middleware/authMiddleware");

const adminOnly = authorizeRoles("admin");

// GET all users
router.get("/", adminOnly, async (req, res) => {
    try {
        const [users] = await db.query(
            `SELECT user_id, username, role, is_active, created_at
             FROM users
             ORDER BY user_id DESC`
        );

        res.json(users);
    } catch (error) {
        console.error("Get users error:", error.message);
        res.status(500).json({
            message: "Failed to retrieve users."
        });
    }
});

// CREATE user
router.post("/", adminOnly, async (req, res) => {
    try {
        const { username, password, role } = req.body;

        if (!username || !username.trim() || !password || !role) {
            return res.status(400).json({
                message: "Username, password, and role are required."
            });
        }

        if (!["cashier", "inventory_staff"].includes(role)) {
            return res.status(400).json({
                message: "Invalid user role."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            `INSERT INTO users (username, password, role)
             VALUES (?, ?, ?)`,
            [username.trim(), hashedPassword, role]
        );

        res.status(201).json({
            message: "User created successfully.",
            user_id: result.insertId
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Username already exists."
            });
        }

        console.error("Create user error:", error.message);
        res.status(500).json({
            message: "Failed to create user."
        });
    }
});

// UPDATE user
router.put("/:id", adminOnly, async (req, res) => {
    try {
        const { username, password, role } = req.body;
        const userId = req.params.id;

        if (!username || !username.trim() || !role) {
            return res.status(400).json({
                message: "Username and role are required."
            });
        }

        if (!["cashier", "inventory_staff"].includes(role)) {
            return res.status(400).json({
                message: "Invalid user role."
            });
        }

        const [existing] = await db.query(
            "SELECT user_id FROM users WHERE user_id = ?",
            [userId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        if (password && password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters."
            });
        }

        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);

            await db.query(
                `UPDATE users
                 SET username = ?, password = ?, role = ?
                 WHERE user_id = ?`,
                [username.trim(), hashedPassword, role, userId]
            );
        } else {
            await db.query(
                `UPDATE users
                 SET username = ?, role = ?
                 WHERE user_id = ?`,
                [username.trim(), role, userId]
            );
        }

        res.json({
            message: "User updated successfully."
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Username already exists."
            });
        }

        console.error("Update user error:", error.message);
        res.status(500).json({
            message: "Failed to update user."
        });
    }
});

// ACTIVATE / DEACTIVATE user
router.patch("/:id/status", adminOnly, async (req, res) => {
    try {
        const { is_active } = req.body;
        const userId = req.params.id;

        if (![0, 1, true, false].includes(is_active)) {
            return res.status(400).json({
                message: "Invalid account status."
            });
        }

        const [result] = await db.query(
            "UPDATE users SET is_active = ? WHERE user_id = ?",
            [is_active ? 1 : 0, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.json({
            message: is_active
                ? "User account activated."
                : "User account deactivated."
        });
    } catch (error) {
        console.error("Update user status error:", error.message);
        res.status(500).json({
            message: "Failed to update account status."
        });
    }
});

module.exports = router;
