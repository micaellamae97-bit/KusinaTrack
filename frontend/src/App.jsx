
import { useEffect, useState } from "react";

import Login from "./components/Login";
import Ingredients from "./components/Ingredients";
import FoodItems from "./components/FoodItems";
import Recipes from "./components/Recipes";
import FoodPreparation from "./components/FoodPreparation";
import Sales from "./components/Sales";
import Expenses from "./components/Expenses";
import Reports from "./components/Reports";
import Users from "./components/Users";

import { apiRequest } from "./utils/api";

import "./App.css";

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(() =>
        Boolean(localStorage.getItem("kusinatrack_token"))
    );

    const [admin, setAdmin] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("kusinatrack_admin"));
        } catch {
            return null;
        }
    });

    const [dashboard, setDashboard] = useState(null);
    const [ingredients, setIngredients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activePage, setActivePage] = useState("Dashboard");

    const role = admin?.role || "admin";

    const roleNames = {
        admin: "Administrator",
        cashier: "Cashier",
        inventory_staff: "Inventory Staff",
    };

    const menuItems = {
        admin: [
            "Dashboard",
            "Food Items",
            "Ingredients",
            "Recipes",
            "Food Preparation",
            "Sales",
            "Expenses",
            "Reports",
            "User Management",
        ],
        cashier: [
            "Dashboard",
            "Food Items",
            "Ingredients",
            "Recipes",
            "Sales",
        ],
        inventory_staff: [
            "Dashboard",
            "Food Items",
            "Ingredients",
            "Recipes",
            "Food Preparation",
        ],
    };

    const allowedMenu = menuItems[role] || menuItems.admin;

    const handleLogout = () => {
        localStorage.removeItem("kusinatrack_token");
        localStorage.removeItem("kusinatrack_admin");

        setAdmin(null);
        setIsAuthenticated(false);
        setDashboard(null);
        setIngredients([]);
        setActivePage("Dashboard");
        setError("");
        setLoading(false);
    };

    useEffect(() => {
        const handleSessionExpired = () => {
            handleLogout();
        };

        window.addEventListener(
            "kusinatrack-session-expired",
            handleSessionExpired
        );

        return () => {
            window.removeEventListener(
                "kusinatrack-session-expired",
                handleSessionExpired
            );
        };
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            setLoading(false);
            return;
        }

        let cancelled = false;

        const loadDashboard = async () => {
            try {
                setLoading(true);
                setError("");

                const [dashboardData, ingredientsData] = await Promise.all([
                    apiRequest("/dashboard"),
                    apiRequest("/ingredients"),
                ]);

                if (cancelled) return;

                setDashboard(dashboardData);
                setIngredients(ingredientsData);
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadDashboard();

        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    const handleLogin = (accountData) => {
        setAdmin(accountData);
        setIsAuthenticated(true);
        setActivePage("Dashboard");
        setError("");
        setLoading(true);
    };

    const formatMoney = (amount) =>
        Number(amount || 0).toLocaleString("en-PH", {
            style: "currency",
            currency: "PHP",
        });

    if (!isAuthenticated) {
        return <Login onLogin={handleLogin} />;
    }

    const lowStockIngredients = ingredients.filter(
        (ingredient) =>
            Number(ingredient.current_stock) <=
            Number(ingredient.minimum_stock)
    );

    const currentPage = allowedMenu.includes(activePage)
        ? activePage
        : "Dashboard";

    return (
        <div className="app">
            <aside className="sidebar">
                <h2 className="logo">KusinaTrack</h2>

                <p className="menu-label">MAIN MENU</p>

                <nav>
                    {allowedMenu.map((item) => (
                        <a
                            key={item}
                            href="#"
                            className={currentPage === item ? "active" : ""}
                            onClick={(e) => {
                                e.preventDefault();
                                setActivePage(item);
                            }}
                        >
                            {item}
                        </a>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <p>{admin?.username || "User"}</p>
                    <small>{roleNames[role] || "User"}</small>

                    <button
                        className="logout-button"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                </div>
            </aside>

            <main className="main-content">
                {currentPage === "Food Items" ? (
                    <FoodItems />
                ) : currentPage === "Ingredients" ? (
                    <Ingredients />
                ) : currentPage === "Recipes" ? (
                    <Recipes />
                ) : currentPage === "Food Preparation" ? (
                    <FoodPreparation />
                ) : currentPage === "Sales" ? (
                    <Sales />
                ) : currentPage === "Expenses" && role === "admin" ? (
                    <Expenses />
                ) : currentPage === "Reports" && role === "admin" ? (
                    <Reports />
                ) : currentPage === "User Management" && role === "admin" ? (
    <Users />
                ) : currentPage === "Dashboard" ? (
                    <>
                        {loading ? (
                            <p>Loading dashboard...</p>
                        ) : error ? (
                            <p>Error: {error}</p>
                        ) : dashboard ? (
                            <>
                                <header className="topbar">
                                    <div>
                                        <h2>Dashboard</h2>
                                        <p>
                                            Welcome back,{" "}
                                            {admin?.username || "User"}!
                                            Here's what's happening today.
                                        </p>
                                    </div>

                                    <div className="admin-profile">
                                        {admin?.username || "User"}
                                    </div>
                                </header>

                                <section className="summary-cards">
                                    {(role === "admin" ||
                                        role === "cashier") && (
                                        <div className="summary-card">
                                            <p>Total Sales</p>
                                            <h2>
                                                {formatMoney(
                                                    dashboard.sales.total
                                                )}
                                            </h2>
                                            <span>Today's sales</span>
                                        </div>
                                    )}

                                    {role === "admin" && (
                                        <>
                                            <div className="summary-card">
                                                <p>Total Expenses</p>
                                                <h2>
                                                    {formatMoney(
                                                        dashboard.expenses.total
                                                    )}
                                                </h2>
                                                <span>Today's expenses</span>
                                            </div>

                                            <div className="summary-card">
                                                <p>Estimated Net Profit</p>
                                                <h2>
                                                    {formatMoney(
                                                        dashboard.estimated_net_profit.total
                                                    )}
                                                </h2>
                                                <span>Today's profit</span>
                                            </div>
                                        </>
                                    )}

                                    <div className="summary-card">
                                        <p>Prepared Stock</p>
                                        <h2>
                                            {dashboard.inventory.total_prepared_stock}
                                        </h2>
                                        <span>Available servings</span>
                                    </div>
                                </section>

                                <section className="content-card">
                                    <div className="section-heading">
                                        <div>
                                            <h3>Ingredient Stock Alerts</h3>
                                            <p>
                                                Ingredients that need restocking
                                            </p>
                                        </div>

                                        {role !== "cashier" && (
                                            <button
                                                onClick={() =>
                                                    setActivePage("Ingredients")
                                                }
                                            >
                                                Manage Ingredients
                                            </button>
                                        )}
                                    </div>

                                    {lowStockIngredients.length > 0 ? (
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Ingredient</th>
                                                    <th>Remaining Stock</th>
                                                    <th>Minimum Stock</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {lowStockIngredients.map(
                                                    (ingredient) => {
                                                        const outOfStock =
                                                            Number(
                                                                ingredient.current_stock
                                                            ) <= 0;

                                                        return (
                                                            <tr
                                                                key={
                                                                    ingredient.ingredient_id
                                                                }
                                                            >
                                                                <td>
                                                                    {ingredient.ingredient_name}
                                                                </td>
                                                                <td>
                                                                    {ingredient.current_stock}{" "}
                                                                    {ingredient.unit}
                                                                </td>
                                                                <td>
                                                                    {ingredient.minimum_stock}{" "}
                                                                    {ingredient.unit}
                                                                </td>
                                                                <td>
                                                                    <span
                                                                        className={`ingredient-status ${
                                                                            outOfStock
                                                                                ? "out"
                                                                                : "low"
                                                                        }`}
                                                                    >
                                                                        {outOfStock
                                                                            ? "Out of Stock"
                                                                            : "Low Stock"}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        );
                                                    }
                                                )}
                                            </tbody>
                                        </table>
                                    ) : (
                                        <p className="no-stock-alerts">
                                            ✓ All ingredients have sufficient stock.
                                        </p>
                                    )}
                                </section>

                                <section className="content-card">
                                    <div className="section-heading">
                                        <div>
                                            <h3>Food Inventory</h3>
                                            <p>
                                                Overview of your prepared food stocks
                                            </p>
                                        </div>

                                        <button
                                            onClick={() =>
                                                setActivePage("Food Items")
                                            }
                                        >
                                            View All
                                        </button>
                                    </div>

                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Food Name</th>
                                                <th>Price</th>
                                                <th>Prepared Stock</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {dashboard.inventory.food_stocks.map(
                                                (food) => (
                                                    <tr key={food.food_id}>
                                                        <td>{food.food_name}</td>
                                                        <td>
                                                            {formatMoney(
                                                                food.selling_price
                                                            )}
                                                        </td>
                                                        <td>
                                                            {food.prepared_stock} servings
                                                        </td>
                                                        <td>
                                                            <span className="status">
                                                                {food.is_available
                                                                    ? "Available"
                                                                    : "Unavailable"}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                )
                                            )}

                                            {dashboard.inventory.food_stocks.length ===
                                                0 && (
                                                <tr>
                                                    <td colSpan="4">
                                                        No food items available.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </section>
                            </>
                        ) : null}
                    </>
                ) : (
                    <section className="content-card">
                        <h2>{currentPage}</h2>
                        <p>This section will be developed next.</p>
                    </section>
                )}
            </main>
        </div>
    );
}

export default App;
