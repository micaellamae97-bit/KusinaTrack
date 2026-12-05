
const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
require("dotenv").config();

// LOGIN
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required.",
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured.");
        }

        // CHECK ADMIN ACCOUNT
        const [admins] = await db.query(
            "SELECT * FROM admins WHERE username = ?",
            [username]
        );

        if (admins.length > 0) {
            const admin = admins[0];

            const passwordMatch = await bcrypt.compare(
                password,
                admin.password
            );

            if (!passwordMatch) {
                return res.status(401).json({
                    message: "Invalid username or password.",
                });
            }

            const token = jwt.sign(
                {
                    admin_id: admin.admin_id,
                    username: admin.username,
                    role: "admin",
                },
                process.env.JWT_SECRET,
                { expiresIn: "1d" }
            );

            return res.status(200).json({
                message: "Login successful!",
                token,
                admin: {
                    admin_id: admin.admin_id,
                    username: admin.username,
                    role: "admin",
                },
                account: {
                    id: admin.admin_id,
                    username: admin.username,
                    role: "admin",
                },
            });
        }

        // CHECK CASHIER OR INVENTORY STAFF ACCOUNT
        const [users] = await db.query(
            "SELECT * FROM users WHERE username = ?",
            [username]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid username or password.",
            });
        }

        const user = users[0];

        if (!user.is_active) {
            return res.status(403).json({
                message: "Your account has been deactivated. Please contact the Admin.",
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid username or password.",
            });
        }

        const token = jwt.sign(
            {
                user_id: user.user_id,
                username: user.username,
                role: user.role,
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(200).json({
            message: "Login successful!",
            token,
            user: {
                user_id: user.user_id,
                username: user.username,
                role: user.role,
            },
            account: {
                id: user.user_id,
                username: user.username,
                role: user.role,
            },
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Failed to login.",
        });
    }
});

module.exports = router;
