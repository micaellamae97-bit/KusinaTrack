
import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

function Sales() {
    const [sales, setSales] = useState([]);
    const [foods, setFoods] = useState([]);
    const [cart, setCart] = useState([]);

    const [foodId, setFoodId] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [paymentMethod, setPaymentMethod] = useState("Cash");

    const [showSaleModal, setShowSaleModal] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);

    const [selectedSale, setSelectedSale] = useState(null);
    const [saleDetails, setSaleDetails] = useState([]);

    const [toast, setToast] = useState("");
    const [toastType, setToastType] = useState("success");
    const [loading, setLoading] = useState(false);

    const notify = (message, type = "success") => {
        setToast(message);
        setToastType(type);

        setTimeout(() => {
            setToast("");
        }, 3000);
    };

    const loadData = async () => {
        try {
            const [salesData, foodsData] = await Promise.all([
                apiRequest("/sales"),
                apiRequest("/foods"),
            ]);

            const salesWithItems = await Promise.all(
                salesData.map(async (sale) => {
                    const details = await apiRequest(`/sales/${sale.sale_id}`);

                    return {
                        ...sale,
                        food_items: (details.items || [])
                            .map(
                                (item) =>
                                    `${item.food_name} (x${item.quantity})`
                            )
                            .join(", "),
                    };
                })
            );

            setSales(salesWithItems);
            setFoods(foodsData);
        } catch (error) {
            notify(error.message, "error");
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const openSaleModal = () => {
        setCart([]);
        setFoodId("");
        setQuantity(1);
        setPaymentMethod("Cash");
        setShowSaleModal(true);
    };

    const addToCart = () => {
        if (!foodId) {
            notify("Please select a food item.", "error");
            return;
        }

        const selectedFood = foods.find(
            (food) => food.food_id === Number(foodId)
        );

        if (!selectedFood) {
            notify("Food item not found.", "error");
            return;
        }

        const amount = Number(quantity);

        if (!Number.isInteger(amount) || amount <= 0) {
            notify("Enter a valid quantity.", "error");
            return;
        }

        if (
            !Number(selectedFood.is_available) ||
            Number(selectedFood.prepared_stock) <= 0
        ) {
            notify("This food item is currently unavailable.", "error");
            return;
        }

        const existingItem = cart.find(
            (item) => item.food_id === selectedFood.food_id
        );

        const currentQuantity = existingItem
            ? existingItem.quantity
            : 0;

        if (
            currentQuantity + amount >
            Number(selectedFood.prepared_stock)
        ) {
            notify(
                `Only ${selectedFood.prepared_stock} servings available.`,
                "error"
            );
            return;
        }

        if (existingItem) {
            setCart(
                cart.map((item) =>
                    item.food_id === selectedFood.food_id
                        ? {
                              ...item,
                              quantity: item.quantity + amount,
                          }
                        : item
                )
            );
        } else {
            setCart([
                ...cart,
                {
                    food_id: selectedFood.food_id,
                    food_name: selectedFood.food_name,
                    selling_price: Number(selectedFood.selling_price),
                    quantity: amount,
                },
            ]);
        }

        setFoodId("");
        setQuantity(1);
        notify("Food item added to order!");
    };

    const removeFromCart = (id) => {
        setCart(cart.filter((item) => item.food_id !== id));
    };

    const totalAmount = cart.reduce(
        (total, item) =>
            total + item.selling_price * item.quantity,
        0
    );

    const recordSale = async () => {
        try {
            setLoading(true);

            const data = await apiRequest("/sales", {
                method: "POST",
                body: JSON.stringify({
                    payment_method: paymentMethod,
                    items: cart.map((item) => ({
                        food_id: item.food_id,
                        quantity: item.quantity,
                    })),
                }),
            });

            setShowConfirmModal(false);
            setShowSaleModal(false);
            setCart([]);

            notify(
                `Sale recorded successfully! Total: ₱${Number(
                    data.total_amount
                ).toFixed(2)}`
            );

            await loadData();
        } catch (error) {
            notify(error.message, "error");
        } finally {
            setLoading(false);
        }
    };

    const viewSale = async (id) => {
        try {
            const data = await apiRequest(`/sales/${id}`);

            setSelectedSale(data.sale);
            setSaleDetails(data.items || []);
            setShowDetailsModal(true);
        } catch (error) {
            notify(error.message, "error");
        }
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleString("en-PH", {
            dateStyle: "medium",
            timeStyle: "short",
        });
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
                    <h2>Sales Management</h2>
                    <p>Record customer orders and monitor sales.</p>
                </div>

                <button
                    type="button"
                    className="new-sale-button"
                    onClick={openSaleModal}
                >
                    + New Sale
                </button>
            </div>

            <div className="content-card">
                <h3>Sales History</h3>

                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Sale ID</th>
                                <th>Food Items</th>
                                <th>Total Amount</th>
                                <th>Payment Method</th>
                                <th>Sale Date</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {sales.length > 0 ? (
                                sales.map((sale) => (
                                    <tr key={sale.sale_id}>
                                        <td>#{sale.sale_id}</td>
                                        <td>
                                            {sale.food_items || "No items"}
                                        </td>
                                        <td>
                                            ₱
                                            {Number(
                                                sale.total_amount
                                            ).toFixed(2)}
                                        </td>
                                        <td>{sale.payment_method}</td>
                                        <td>{formatDate(sale.sale_date)}</td>
                                        <td>
                                            <button
                                                className="edit-button"
                                                onClick={() =>
                                                    viewSale(sale.sale_id)
                                                }
                                            >
                                                View Details
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6">
                                        No sales recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showSaleModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>New Sale</h3>

                            <button
                                onClick={() => setShowSaleModal(false)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="food-form">
                            <label>Food Item</label>

                            <select
                                value={foodId}
                                onChange={(e) => setFoodId(e.target.value)}
                            >
                                <option value="">Select food item</option>

                                {foods
                                    .filter(
                                        (food) =>
                                            Number(food.is_available) === 1 &&
                                            Number(food.prepared_stock) > 0
                                    )
                                    .map((food) => (
                                        <option
                                            key={food.food_id}
                                            value={food.food_id}
                                        >
                                            {food.food_name} - ₱
                                            {Number(
                                                food.selling_price
                                            ).toFixed(2)}
                                            {" "}({food.prepared_stock} available)
                                        </option>
                                    ))}
                            </select>

                            <label>Quantity</label>

                            <input
                                type="number"
                                min="1"
                                value={quantity}
                                onChange={(e) =>
                                    setQuantity(e.target.value)
                                }
                            />

                            <button
                                type="button"
                                className="save-button"
                                onClick={addToCart}
                            >
                                Add to Order
                            </button>
                        </div>

                        <div className="order-list">
                            <h4>Order Items</h4>

                            {cart.length > 0 ? (
                                cart.map((item) => (
                                    <div
                                        className="order-item"
                                        key={item.food_id}
                                    >
                                        <div>
                                            <strong>{item.food_name}</strong>
                                            <p>
                                                {item.quantity} × ₱
                                                {item.selling_price.toFixed(2)}
                                            </p>
                                        </div>

                                        <div>
                                            <strong>
                                                ₱
                                                {(
                                                    item.quantity *
                                                    item.selling_price
                                                ).toFixed(2)}
                                            </strong>

                                            <button
                                                className="delete-button"
                                                onClick={() =>
                                                    removeFromCart(
                                                        item.food_id
                                                    )
                                                }
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p>No items added yet.</p>
                            )}
                        </div>

                        <div className="food-form">
                            <label>Payment Method</label>

                            <select
                                value={paymentMethod}
                                onChange={(e) =>
                                    setPaymentMethod(e.target.value)
                                }
                            >
                                <option value="Cash">Cash</option>
                                <option value="GCash">GCash</option>
                                <option value="Maya">Maya</option>
                            </select>
                        </div>

                        <div className="sale-total">
                            <strong>Total Amount:</strong>
                            <strong>₱{totalAmount.toFixed(2)}</strong>
                        </div>

                        <div className="modal-actions">
                            <button
                                className="cancel-button"
                                onClick={() => setShowSaleModal(false)}
                            >
                                Cancel
                            </button>

                            <button
                                className="save-button"
                                disabled={cart.length === 0}
                                onClick={() => setShowConfirmModal(true)}
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showConfirmModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Confirm Sale</h3>

                        <p>
                            Are you sure you want to record this sale?
                        </p>

                        <p>
                            Total Amount:{" "}
                            <strong>₱{totalAmount.toFixed(2)}</strong>
                        </p>

                        <div className="modal-actions">
                            <button
                                className="cancel-button"
                                disabled={loading}
                                onClick={() =>
                                    setShowConfirmModal(false)
                                }
                            >
                                Go Back
                            </button>

                            <button
                                className="confirm-delete-button"
                                disabled={loading}
                                onClick={recordSale}
                            >
                                {loading ? "Recording..." : "Confirm Sale"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showDetailsModal && selectedSale && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>
                                Sale Details #{selectedSale.sale_id}
                            </h3>

                            <button
                                onClick={() =>
                                    setShowDetailsModal(false)
                                }
                            >
                                ×
                            </button>
                        </div>

                        <p>
                            <strong>Date:</strong>{" "}
                            {formatDate(selectedSale.sale_date)}
                        </p>

                        <p>
                            <strong>Payment:</strong>{" "}
                            {selectedSale.payment_method}
                        </p>

                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Food Item</th>
                                        <th>Quantity</th>
                                        <th>Price</th>
                                        <th>Subtotal</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {saleDetails.map((item) => (
                                        <tr key={item.sale_item_id}>
                                            <td>{item.food_name}</td>
                                            <td>{item.quantity}</td>
                                            <td>
                                                ₱
                                                {Number(
                                                    item.unit_price
                                                ).toFixed(2)}
                                            </td>
                                            <td>
                                                ₱
                                                {Number(
                                                    item.subtotal
                                                ).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="sale-total">
                            <strong>Total:</strong>

                            <strong>
                                ₱
                                {Number(
                                    selectedSale.total_amount
                                ).toFixed(2)}
                            </strong>
                        </div>

                        <div className="modal-actions">
                            <button
                                className="cancel-button"
                                onClick={() =>
                                    setShowDetailsModal(false)
                                }
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Sales;
