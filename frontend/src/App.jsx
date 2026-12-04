
import { useState } from 'react';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('Dashboard');

  const menuItems = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'Food Management', icon: '🍽' },
    { name: 'Ingredients', icon: '🥬' },
    { name: 'Recipes', icon: '📖' },
    { name: 'Food Preparation', icon: '👨‍🍳' },
    { name: 'Sales & Transactions', icon: '🧾' },
    { name: 'Expenses', icon: '💰' },
    { name: 'Reports', icon: '📊' },
  ];

  const transactions = [
    { id: '#TRX-001', item: 'Pork Adobo', quantity: 2, total: 100, time: '09:15 AM', status: 'Completed' },
    { id: '#TRX-002', item: 'Fried Chicken', quantity: 3, total: 135, time: '09:30 AM', status: 'Completed' },
    { id: '#TRX-003', item: 'Sinigang', quantity: 1, total: 60, time: '10:05 AM', status: 'Completed' },
    { id: '#TRX-004', item: 'Pork Adobo', quantity: 2, total: 100, time: '10:20 AM', status: 'Completed' },
  ];

  return (
    <div className="app-container">

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">K</div>
          <div>
            <h2>KusinaTrack</h2>
            <span>Management System</span>
          </div>
        </div>

        <div className="menu-label">MAIN MENU</div>

        <nav className="sidebar-menu">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`menu-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="menu-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-profile">
            <div className="profile-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <span>System Owner</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">

        <header className="top-header">
          <div>
            <span className="breadcrumb">Pages / {activePage}</span>
            <h1>{activePage}</h1>
          </div>
          <div className="header-right">
            <span className="today-label">● Store Active</span>
            <div className="header-avatar">A</div>
          </div>
        </header>

        {activePage === 'Dashboard' ? (
          <>
            <section className="welcome-section">
              <div>
                <h2>Welcome back, Administrator!</h2>
                <p>Here's what's happening in your karinderya today.</p>
              </div>
              <div className="date-display">
                📅 December 4, 2026
              </div>
            </section>

            <section className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Sales</span>
                  <div className="stat-icon green">₱</div>
                </div>
                <h2>₱4,850.00</h2>
                <span className="stat-description">Today's recorded sales</span>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Expenses</span>
                  <div className="stat-icon orange">↗</div>
                </div>
                <h2>₱1,250.00</h2>
                <span className="stat-description">Today's recorded expenses</span>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Food Stocks</span>
                  <div className="stat-icon blue">▤</div>
                </div>
                <h2>85 <small>servings</small></h2>
                <span className="stat-description">Available prepared food</span>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Estimated Net Profit</span>
                  <div className="stat-icon purple">₱</div>
                </div>
                <h2>₱3,600.00</h2>
                <span className="stat-description">Sales minus recorded expenses</span>
              </div>

            </section>

            <section className="dashboard-grid">

              <div className="content-card transactions-card">
                <div className="card-header">
                  <div>
                    <h3>Recent Transactions</h3>
                    <p>Latest customer orders</p>
                  </div>
                  <button className="view-button">View All →</button>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Transaction ID</th>
                        <th>Food Item</th>
                        <th>Qty</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <tr key={transaction.id}>
                          <td>{transaction.id}</td>
                          <td>{transaction.item}</td>
                          <td>{transaction.quantity}</td>
                          <td>₱{transaction.total.toFixed(2)}</td>
                          <td><span className="status">{transaction.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="content-card stock-card">
                <div className="card-header">
                  <div>
                    <h3>Low Stock Alerts</h3>
                    <p>Items that need attention</p>
                  </div>
                </div>

                <div className="stock-item">
                  <div>
                    <strong>Pork</strong>
                    <span>Raw ingredient</span>
                  </div>
                  <span className="stock-warning">2 kg left</span>
                </div>

                <div className="stock-item">
                  <div>
                    <strong>Cooking Oil</strong>
                    <span>Raw ingredient</span>
                  </div>
                  <span className="stock-warning">1 liter left</span>
                </div>

                <div className="stock-item">
                  <div>
                    <strong>Fried Chicken</strong>
                    <span>Prepared food</span>
                  </div>
                  <span className="stock-warning">3 servings</span>
                </div>

                <button className="stock-button">
                  Manage Inventory →
                </button>
              </div>

            </section>

            <footer className="dashboard-footer">
              © 2026 KusinaTrack. All rights reserved.
            </footer>
          </>
        ) : (
          <section className="placeholder-page">
            <div className="placeholder-icon">⚙</div>
            <h2>{activePage}</h2>
            <p>This module will be developed in the next stages of KusinaTrack.</p>
          </section>
        )}

      </main>
    </div>
  );
}

export default App;
