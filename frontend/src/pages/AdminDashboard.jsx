
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaShoppingBag,
  FaUtensils,
  FaUsers,
  FaRupeeSign,
  FaClipboardList,
} from "react-icons/fa";

import API from "../api";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem("quickbite_token");

        const response = await API.get("/orders/admin/all", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const orders = response.data.orders || [];

        setStats({
          totalOrders: orders.length,
          totalRevenue: orders
            .filter((order) => order.payment_status === "Paid")
            .reduce(
              (total, order) => total + Number(order.total_amount || 0),
              0
            ),
          pendingOrders: orders.filter(
            (order) => order.order_status === "Pending"
          ).length,
          deliveredOrders: orders.filter(
            (order) => order.order_status === "Delivered"
          ).length,
        });
      } catch (error) {
        setError(
          error.response?.data?.message ||
            "Unable to load dashboard statistics."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const cards = [
    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: <FaShoppingBag />,
    },
    {
      title: "Total Revenue",
      value: `₹${stats.totalRevenue.toFixed(2)}`,
      icon: <FaRupeeSign />,
    },
    {
      title: "Pending Orders",
      value: stats.pendingOrders,
      icon: <FaClipboardList />,
    },
    {
      title: "Delivered Orders",
      value: stats.deliveredOrders,
      icon: <FaUsers />,
    },
  ];

  if (loading) {
    return <div className="admin-dashboard-loading">Loading dashboard...</div>;
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <span>QUICK BITE ADMIN</span>
          <h1>Dashboard</h1>
          <p>Welcome to your restaurant management dashboard.</p>
        </div>
      </div>

      {error && <p className="admin-dashboard-error">{error}</p>}

      <div className="admin-dashboard-stats">
        {cards.map((card) => (
          <div className="admin-stat-card" key={card.title}>
            <div className="admin-stat-icon">{card.icon}</div>
            <div>
              <p>{card.title}</p>
              <h2>{card.value}</h2>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-dashboard-actions">
        <h2>Quick Management</h2>

        <div className="admin-action-links">
          <Link to="/admin/orders">
            <FaShoppingBag />
            Manage Orders
          </Link>

          <Link to="/admin/foods">
            <FaUtensils />
            Manage Foods
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
