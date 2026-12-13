
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaShoppingBag,
  FaBox,
  FaMapMarkerAlt,
  FaArrowLeft,
} from "react-icons/fa";

import API from "../api";
import "./Orders.css";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem("quickbite_token");

      const response = await API.get("/orders/my-orders", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log("My Orders API Response:", response.data);

setOrders(response.data.orders || []);

    } catch (err) {
      console.error("Orders error:", err.response?.data || err);

      setError(
        err.response?.data?.message || "Unable to load your orders."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="orders-page">
      <div className="orders-container">

        <div className="orders-heading">
          <div>
            <span>MY ACCOUNT</span>
            <h1>My Orders</h1>
            <p>View and track all your Quick Bite orders.</p>
          </div>

          <Link to="/profile" className="orders-back-button">
            <FaArrowLeft /> Back to Profile
          </Link>
        </div>

        <div className="orders-content">

          <div className="orders-top">
            <h2>
              <FaShoppingBag /> Order History
            </h2>

            <span>{orders.length} Orders</span>
          </div>

          {loading ? (
            <p className="orders-message">Loading your orders...</p>
          ) : error ? (
            <p className="orders-error">{error}</p>
          ) : orders.length === 0 ? (
            <div className="orders-empty">
              <FaBox />
              <h3>No orders yet!</h3>
              <p>Your delicious food orders will appear here.</p>

              <Link to="/" className="start-order-button">
                Start Ordering
              </Link>
            </div>
          ) : (
            <div className="orders-list">

              {orders.map((order) => (
                <div className="order-card" key={order.id}>

                  <div className="order-card-header">
                    <div>
                      <small>ORDER ID</small>
                      <h3>#{order.id}</h3>
                    </div>

                    <div className="order-status">
                      {order.order_status}
                    </div>
                  </div>

                  <div className="order-date">
                    Ordered on: {formatDate(order.created_at)}
                  </div>

                  <div className="order-items">
                    {order.items?.map((item) => (
                      <div className="order-item" key={item.id}>
                        <div>
                          <h4>{item.food_name}</h4>
                          <p>
                            ₹{Number(item.unit_price).toFixed(2)} × {item.quantity}
                          </p>
                        </div>

                        <strong>
                          ₹{Number(item.line_total).toFixed(2)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="order-delivery">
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

                  <div className="order-card-footer">
                    <div>
                      <small>Payment Status</small>
                      <strong>{order.payment_status}</strong>
                    </div>

                    <div className="order-total">
                      <small>Total Amount</small>
                      <strong>
                        ₹{Number(order.total_amount).toFixed(2)}
                      </strong>
                    </div>
                  </div>
<Link
  to={`/orders/${order.id}`}
  className="view-order-button"
>
  View Order Details →
</Link>
                </div>
              ))}

            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default Orders;
