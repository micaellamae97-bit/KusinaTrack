
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { authorizeRoles } = require("../middleware/authMiddleware");

const allRoles = authorizeRoles("admin", "cashier", "inventory_staff");

// GET dashboard summary
router.get("/", allRoles, async (req, res) => {
    try {
        // Get sales summary
        const [sales] = await db.query(
            `SELECT
                COALESCE(SUM(total_amount), 0) AS total_sales,

                COALESCE(SUM(
                    CASE WHEN DATE(sale_date) = CURDATE()
                    THEN total_amount ELSE 0 END
                ), 0) AS daily_sales,

                COALESCE(SUM(
                    CASE WHEN YEARWEEK(sale_date, 1) = YEARWEEK(CURDATE(), 1)
                    THEN total_amount ELSE 0 END
                ), 0) AS weekly_sales,

                COALESCE(SUM(
                    CASE WHEN YEAR(sale_date) = YEAR(CURDATE())
                    AND MONTH(sale_date) = MONTH(CURDATE())
                    THEN total_amount ELSE 0 END
                ), 0) AS monthly_sales

            FROM sales`
        );

        // Get expenses summary
        const [expenses] = await db.query(
            `SELECT
                COALESCE(SUM(amount), 0) AS total_expenses,

                COALESCE(SUM(
                    CASE WHEN expense_date = CURDATE()
                    THEN amount ELSE 0 END
                ), 0) AS daily_expenses,

                COALESCE(SUM(
                    CASE WHEN YEARWEEK(expense_date, 1) = YEARWEEK(CURDATE(), 1)
                    THEN amount ELSE 0 END
                ), 0) AS weekly_expenses,

                COALESCE(SUM(
                    CASE WHEN YEAR(expense_date) = YEAR(CURDATE())
                    AND MONTH(expense_date) = MONTH(CURDATE())
                    THEN amount ELSE 0 END
                ), 0) AS monthly_expenses

            FROM expenses`
        );

        // Get prepared food stock summary
        const [stocks] = await db.query(
            `SELECT
                COALESCE(SUM(prepared_stock), 0) AS total_prepared_stock,
                COUNT(*) AS total_food_items,
                COALESCE(SUM(
                    CASE WHEN prepared_stock <= 0 THEN 1 ELSE 0 END
                ), 0) AS out_of_stock_items
            FROM food_items`
        );

        // Get individual food stocks
        const [foodStocks] = await db.query(
            `SELECT
                food_id,
                food_name,
                prepared_stock,
                selling_price,
                is_available
            FROM food_items
            ORDER BY food_name ASC`
        );

        const totalSales = Number(sales[0].total_sales);
        const totalExpenses = Number(expenses[0].total_expenses);

        res.status(200).json({
            message: "Dashboard data retrieved successfully!",

            sales: {
                total: totalSales,
                daily: Number(sales[0].daily_sales),
                weekly: Number(sales[0].weekly_sales),
                monthly: Number(sales[0].monthly_sales)
            },

            expenses: {
                total: totalExpenses,
                daily: Number(expenses[0].daily_expenses),
                weekly: Number(expenses[0].weekly_expenses),
                monthly: Number(expenses[0].monthly_expenses)
            },

            estimated_net_profit: {
                total: Number((totalSales - totalExpenses).toFixed(2)),
                daily: Number((
                    Number(sales[0].daily_sales) -
                    Number(expenses[0].daily_expenses)
                ).toFixed(2)),
                weekly: Number((
                    Number(sales[0].weekly_sales) -
                    Number(expenses[0].weekly_expenses)
                ).toFixed(2)),
                monthly: Number((
                    Number(sales[0].monthly_sales) -
                    Number(expenses[0].monthly_expenses)
                ).toFixed(2))
            },

            inventory: {
                total_prepared_stock: Number(stocks[0].total_prepared_stock),
                total_food_items: Number(stocks[0].total_food_items),
                out_of_stock_items: Number(stocks[0].out_of_stock_items),
                food_stocks: foodStocks
            }
        });

    } catch (error) {
        console.error("Dashboard error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve dashboard data."
        });
    }
});

module.exports = router;
