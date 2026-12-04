
import { useEffect, useState } from "react";
import Ingredients from "./components/Ingredients";   
import FoodItems from "./components/FoodItems";
import Recipes from "./components/Recipes";
import FoodPreparation from "./components/FoodPreparation";

import "./App.css";

function App() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState("Dashboard");

  useEffect(() => {
    fetch("http://localhost:5000/api/dashboard")
      .then((response) => {
        if (!response.ok) throw new Error("Failed to load dashboard.");
        return response.json();
      })
      .then((data) => {
        setDashboard(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString("en-PH", {
      style: "currency",
      currency: "PHP",
    });

  const menuItems = [
    "Dashboard",
    "Food Items",
    "Ingredients",
    "Recipes",
    "Food Preparation",
    "Sales",
    "Expenses",
    "Reports",
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">KusinaTrack</h2>
        <p className="menu-label">MAIN MENU</p>

        <nav>
          {menuItems.map((item) => (
            <a
              key={item}
              href="#"
              className={activePage === item ? "active" : ""}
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
          <p>Admin Account</p>
          <small>Administrator</small>
        </div>
      </aside>

      <main className="main-content">
  {activePage === "Food Items" ? (
  <FoodItems />
) : activePage === "Ingredients" ? (
  <Ingredients />
) : activePage === "Recipes" ? (
  <Recipes />
  ) : activePage === "Food Preparation" ? (
  <FoodPreparation />
) : activePage === "Dashboard" ? (
          <>
            {loading ? (
              <p>Loading dashboard...</p>
            ) : error ? (
              <p>Error: {error}</p>
            ) : (
              <>
                <header className="topbar">
                  <div>
                    <h2>Dashboard</h2>
                    <p>Welcome back! Here's what's happening today.</p>
                  </div>
                  <div className="admin-profile">Admin</div>
                </header>

                <section className="summary-cards">
                  <div className="summary-card">
                    <p>Total Sales</p>
                    <h2>{formatMoney(dashboard.sales.total)}</h2>
                    <span>Today's sales</span>
                  </div>

                  <div className="summary-card">
                    <p>Total Expenses</p>
                    <h2>{formatMoney(dashboard.expenses.total)}</h2>
                    <span>Today's expenses</span>
                  </div>

                  <div className="summary-card">
                    <p>Estimated Net Profit</p>
                    <h2>{formatMoney(dashboard.estimated_net_profit.total)}</h2>
                    <span>Today's profit</span>
                  </div>

                  <div className="summary-card">
                    <p>Prepared Stock</p>
                    <h2>{dashboard.inventory.total_prepared_stock}</h2>
                    <span>Available servings</span>
                  </div>
                </section>

                <section className="content-card">
                  <div className="section-heading">
                    <div>
                      <h3>Food Inventory</h3>
                      <p>Overview of your prepared food stocks</p>
                    </div>
                    <button onClick={() => setActivePage("Food Items")}>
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
                      {dashboard.inventory.food_stocks.map((food) => (
                        <tr key={food.food_id}>
                          <td>{food.food_name}</td>
                          <td>{formatMoney(food.selling_price)}</td>
                          <td>{food.prepared_stock} servings</td>
                          <td>
                            <span className="status">
                              {food.is_available ? "Available" : "Unavailable"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </>
            )}
          </>
        ) : (
          <section className="content-card">
            <h2>{activePage}</h2>
            <p>This section will be developed next.</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
