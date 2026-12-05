
import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

function getLocalDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getDateKey(value) {
    return String(value).slice(0, 10);
}

function Reports() {
    const today = getLocalDate(new Date());
    const firstDay = getLocalDate(
        new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    );

    const [sales, setSales] = useState([]);
    const [expenses, setExpenses] = useState([]);

    const [startDate, setStartDate] = useState(firstDay);
    const [endDate, setEndDate] = useState(today);

    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState("");
    const [toastType, setToastType] = useState("success");

    const notify = (message, type = "success") => {
        setToast(message);
        setToastType(type);

        setTimeout(() => setToast(""), 3000);
    };

    const loadData = async () => {
        try {
            setLoading(true);

            const [salesData, expensesData] = await Promise.all([
                apiRequest("/sales"),
                apiRequest("/expenses"),
            ]);

            setSales(salesData);
            setExpenses(expensesData);
        } catch (error) {
            notify(error.message, "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const filteredSales = sales.filter((sale) => {
        const date = getDateKey(sale.sale_date);
        return date >= startDate && date <= endDate;
    });

    const filteredExpenses = expenses.filter((expense) => {
        const date = getDateKey(expense.expense_date);
        return date >= startDate && date <= endDate;
    });

    const totalSales = filteredSales.reduce(
        (total, sale) => total + Number(sale.total_amount),
        0
    );

    const totalExpenses = filteredExpenses.reduce(
        (total, expense) => total + Number(expense.amount),
        0
    );

    const netProfit = totalSales - totalExpenses;

    const formatDate = (value) => {
        const date = getDateKey(value);
        const [year, month, day] = date.split("-").map(Number);

        return new Date(year, month - 1, day).toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const exportCSV = () => {
        const rows = [
            ["KusinaTrack Sales and Expenses Report"],
            [`Report Period: ${startDate} to ${endDate}`],
            [],
            ["SUMMARY"],
            ["Total Sales", totalSales.toFixed(2)],
            ["Total Expenses", totalExpenses.toFixed(2)],
            ["Estimated Net Profit", netProfit.toFixed(2)],
            [],
            ["SALES"],
            ["Sale ID", "Date", "Payment Method", "Total Amount"],
            ...filteredSales.map((sale) => [
                sale.sale_id,
                formatDate(sale.sale_date),
                sale.payment_method,
                Number(sale.total_amount).toFixed(2),
            ]),
            [],
            ["EXPENSES"],
            ["Expense ID", "Date", "Description", "Amount"],
            ...filteredExpenses.map((expense) => [
                expense.expense_id,
                formatDate(expense.expense_date),
                expense.description,
                Number(expense.amount).toFixed(2),
            ]),
        ];

        const csvContent = rows
            .map((row) =>
                row
                    .map((value) =>
                        `"${String(value ?? "").replace(/"/g, '""')}"`
                    )
                    .join(",")
            )
            .join("\n");

        const blob = new Blob(["\uFEFF" + csvContent], {
            type: "text/csv;charset=utf-8;",
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `KusinaTrack_Report_${startDate}_to_${endDate}.csv`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);

        notify("Report exported successfully!");
    };

    return (
        <div className="page-container">
            {toast && (
                <div className={`toast-message ${toastType}`}>
                    {toast}
                </div>
            )}

            <div className="page-header">
                <div>
                    <h2>Reports</h2>
                    <p>View and export your sales and expense reports.</p>
                </div>

                <button
                    type="button"
                    className="export-csv-button"
                    onClick={exportCSV}
                    disabled={loading}
                >
                    <span>↓</span> Export CSV
                </button>
            </div>

            <div className="content-card">
                <h3>Filter Report Period</h3>

                <div className="report-filters">
                    <div className="food-form">
                        <label>Start Date</label>
                        <input
                            type="date"
                            value={startDate}
                            max={endDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>

                    <div className="food-form">
                        <label>End Date</label>
                        <input
                            type="date"
                            value={endDate}
                            min={startDate}
                            max={today}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>

                    <button
                        className="edit-button"
                        onClick={loadData}
                        disabled={loading}
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="content-card">
                    <p>Loading report data...</p>
                </div>
            ) : (
                <>
                    <div className="report-summary">
                        <div className="content-card">
                            <p>Total Sales</p>
                            <h2>₱{totalSales.toFixed(2)}</h2>
                            <span>{filteredSales.length} transactions</span>
                        </div>

                        <div className="content-card">
                            <p>Total Expenses</p>
                            <h2>₱{totalExpenses.toFixed(2)}</h2>
                            <span>{filteredExpenses.length} records</span>
                        </div>

                        <div className="content-card">
                            <p>Estimated Net Profit</p>
                            <h2
                                className={
                                    netProfit < 0 ? "negative-profit" : ""
                                }
                            >
                                ₱{netProfit.toFixed(2)}
                            </h2>
                            <span>Sales minus expenses</span>
                        </div>
                    </div>

                    <div className="content-card">
                        <h3>Sales Report</h3>

                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Sale ID</th>
                                        <th>Date</th>
                                        <th>Payment Method</th>
                                        <th>Total Amount</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredSales.length > 0 ? (
                                        filteredSales.map((sale) => (
                                            <tr key={sale.sale_id}>
                                                <td>#{sale.sale_id}</td>
                                                <td>
                                                    {formatDate(sale.sale_date)}
                                                </td>
                                                <td>{sale.payment_method}</td>
                                                <td>
                                                    ₱
                                                    {Number(
                                                        sale.total_amount
                                                    ).toFixed(2)}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4">
                                                No sales found for this period.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="content-card">
                        <h3>Expenses Report</h3>

                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Expense ID</th>
                                        <th>Date</th>
                                        <th>Description</th>
                                        <th>Amount</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredExpenses.length > 0 ? (
                                        filteredExpenses.map((expense) => (
                                            <tr key={expense.expense_id}>
                                                <td>#{expense.expense_id}</td>
                                                <td>
                                                    {formatDate(
                                                        expense.expense_date
                                                    )}
                                                </td>
                                                <td>{expense.description}</td>
                                                <td>
                                                    ₱
                                                    {Number(
                                                        expense.amount
                                                    ).toFixed(2)}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4">
                                                No expenses found for this period.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default Reports;
