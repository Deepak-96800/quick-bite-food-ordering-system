
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import API from "../api";
import "./AdminCustomerDetails.css";

function AdminCustomerDetails() {
  const { id } = useParams();

  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCustomerDetails = async () => {
      try {
        const token = localStorage.getItem("quickbite_token");

        const response = await API.get(`/admin/customers/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setCustomer(response.data.customer);
        setOrders(response.data.orders || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load customer details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="customer-details-loading">
        Loading customer details...
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="customer-details-page">
        <p className="customer-details-error">
          {error || "Customer not found."}
        </p>
        <Link to="/admin/customers" className="customer-back-button">
          ← Back to Customers
        </Link>
      </div>
    );
  }

  return (
    <div className="customer-details-page">
      <Link to="/admin/customers" className="customer-back-button">
        ← Back to Customers
      </Link>

      <div className="customer-details-header">
        <div>
          <h1>Customer Details</h1>
          <p>View customer information and order history.</p>
        </div>
      </div>

      <div className="customer-profile-card">
        <div className="customer-avatar">
          {customer.name.charAt(0).toUpperCase()}
        </div>

        <div className="customer-profile-info">
          <h2>{customer.name}</h2>
          <p>{customer.email}</p>
          <span>
            Registered on{" "}
            {new Date(customer.created_at).toLocaleDateString("en-IN")}
          </span>
        </div>
      </div>

      <div className="customer-order-summary">
        <div className="customer-summary-card">
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </div>

        <div className="customer-summary-card">
          <span>Total Spending</span>
          <strong>
            ₹
            {orders
              .filter((order) => order.payment_status === "Paid")
              .reduce(
                (total, order) => total + Number(order.total_amount),
                0
              )
              .toFixed(2)}
          </strong>
        </div>
      </div>

      <div className="customer-history-section">
        <h2>Order History</h2>

        {orders.length === 0 ? (
          <div className="customer-no-orders">
            This customer has not placed any orders yet.
          </div>
        ) : (
          orders.map((order) => (
            <div className="customer-order-card" key={order.id}>
              <div className="customer-order-top">
                <div>
                  <h3>Order #{order.id}</h3>
                  <span>
                    {new Date(order.created_at).toLocaleString("en-IN")}
                  </span>
                </div>

                <strong>
                  ₹{Number(order.total_amount).toFixed(2)}
                </strong>
              </div>

              <div className="customer-order-items">
                {order.items.map((item, index) => (
                  <div key={index} className="customer-order-item">
                    <span>
                      {item.food_name} × {item.quantity}
                    </span>
                    <span>
                      ₹{Number(item.line_total).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="customer-order-bottom">
                <span>
                  Order: <strong>{order.order_status}</strong>
                </span>

                <span>
                  Payment: <strong>{order.payment_status}</strong>
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default AdminCustomerDetails;
