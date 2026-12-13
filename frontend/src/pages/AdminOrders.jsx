
import { useEffect, useState } from "react";
import {
  FaShoppingBag,
  FaMapMarkerAlt,
  FaSyncAlt,
} from "react-icons/fa";

import API from "../api";
import "./AdminOrders.css";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const statuses = [
    "Pending",
    "Confirmed",
    "Preparing",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
  ];

  const fetchOrders = async () => {
    try {
      setError("");

      const token = localStorage.getItem("quickbite_token");

      const response = await API.get("/orders/admin/all", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setOrders(response.data.orders || []);
    } catch (err) {
      console.error("Admin Orders Error:", err.response?.data || err);
      setError(
        err.response?.data?.message ||
          "Unable to load customer orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId);

      const token = localStorage.getItem("quickbite_token");

      await API.patch(
        `/orders/${orderId}/status`,
        { order_status: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          String(order.id) === String(orderId)
            ? { ...order, order_status: newStatus }
            : order
        )
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to update order status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="admin-orders-page">
      <div className="admin-orders-container">

        <div className="admin-orders-heading">
          <div>
            <span>QUICK BITE ADMIN</span>
            <h1>Order Management</h1>
            <p>Manage and track all customer orders.</p>
          </div>

          <button
            className="refresh-orders-button"
            onClick={fetchOrders}
          >
            <FaSyncAlt /> Refresh Orders
          </button>
        </div>

        <div className="admin-orders-summary">
          <div className="admin-order-stat">
            <FaShoppingBag />
            <div>
              <h3>{orders.length}</h3>
              <p>Total Orders</p>
            </div>
          </div>

          <div className="admin-order-stat">
            <FaShoppingBag />
            <div>
              <h3>
                {orders.filter(
                  (order) => order.order_status === "Pending"
                ).length}
              </h3>
              <p>Pending Orders</p>
            </div>
          </div>

          <div className="admin-order-stat">
            <FaShoppingBag />
            <div>
              <h3>
                {orders.filter(
                  (order) => order.order_status === "Delivered"
                ).length}
              </h3>
              <p>Delivered Orders</p>
            </div>
          </div>
        </div>

        <div className="admin-orders-content">
          <h2>All Customer Orders</h2>

          {loading ? (
            <p className="admin-orders-message">
              Loading customer orders...
            </p>
          ) : error ? (
            <p className="admin-orders-error">{error}</p>
          ) : orders.length === 0 ? (
            <p className="admin-orders-message">
              No customer orders found.
            </p>
          ) : (
            <div className="admin-orders-list">
              {orders.map((order) => (
                <div className="admin-order-card" key={order.id}>

                  <div className="admin-order-card-header">
                    <div>
                      <small>ORDER ID</small>
                      <h3>#{order.id}</h3>
                    </div>

                    <div className="admin-order-date">
                      {formatDate(order.created_at)}
                    </div>
                  </div>

                  <div className="admin-order-customer">
                    <h4>
                      {order.customer_name ||
                        order.user_name ||
                        "Customer"}
                    </h4>
                    <p>{order.customer_email || order.email || ""}</p>
                    <p>{order.delivery_phone}</p>
                  </div>

                  <div className="admin-order-items">
                    <h4>Ordered Items</h4>

                    {order.items?.map((item, index) => (
                      <div
                        className="admin-order-item"
                        key={item.id || index}
                      >
                        <span>
                          {item.food_name} × {item.quantity}
                        </span>
                        <strong>
                          ₹{Number(item.line_total).toFixed(2)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="admin-order-delivery">
                    <FaMapMarkerAlt />
                    <div>
                      <strong>Delivery Address</strong>
                      <p>
                        {order.delivery_address},{" "}
                        {order.delivery_city},{" "}
                        {order.delivery_state} -{" "}
                        {order.delivery_postal_code}
                      </p>
                    </div>
                  </div>

                  <div className="admin-order-footer">
                    <div>
                      <small>Total Amount</small>
                      <h3>
                        ₹{Number(order.total_amount).toFixed(2)}
                      </h3>
                    </div>

                    <div>
                      <small>Payment</small>
                      <strong>{order.payment_status}</strong>
                    </div>

                    <div className="admin-status-control">
                      <small>Order Status</small>

                      <select
                        value={order.order_status}
                        disabled={updatingId === order.id}
                        onChange={(e) =>
                          handleStatusChange(
                            order.id,
                            e.target.value
                          )
                        }
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      {updatingId === order.id && (
                        <small>Updating...</small>
                      )}
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default AdminOrders;
