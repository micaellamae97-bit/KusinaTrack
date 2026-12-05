
const express = require("express");
const cors = require("cors");
const db = require("./config/db");
require("dotenv").config();

const authMiddleware = require("./middleware/authMiddleware");

const foodRoutes = require("./routes/foodRoutes");
const ingredientRoutes = require("./routes/ingredientRoutes");
const recipeRoutes = require("./routes/recipeRoutes");
const preparationRoutes = require("./routes/preparationRoutes");
const salesRoutes = require("./routes/salesRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Public routes
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to KusinaTrack API!"
    });
});

// Login must remain public.
app.use("/api/auth", authRoutes);

// Protected routes: valid JWT token required.
app.use("/api/foods", authMiddleware, foodRoutes);
app.use("/api/ingredients", authMiddleware, ingredientRoutes);
app.use("/api/recipes", authMiddleware, recipeRoutes);
app.use("/api/preparations", authMiddleware, preparationRoutes);
app.use("/api/sales", authMiddleware, salesRoutes);
app.use("/api/expenses", authMiddleware, expenseRoutes);
app.use("/api/dashboard", authMiddleware, dashboardRoutes);
app.use("/api/users", authMiddleware, userRoutes);

// Protected database test endpoint
app.get("/api/test-db", authMiddleware, async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            message: "Database connected successfully!",
            database: rows[0].database_name
        });
    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            message: "Database connection failed."
        });
    }
});

// Environment diagnostic (does not expose secret values)
console.log("ENV CHECK:", {
    hasJWT_SECRET: !!process.env.JWT_SECRET,
    nodeEnv: process.env.NODE_ENV,
    workingDirectory: process.cwd()
});

app.listen(PORT, () => {
    console.log(`KusinaTrack server running on port ${PORT}`);
});
