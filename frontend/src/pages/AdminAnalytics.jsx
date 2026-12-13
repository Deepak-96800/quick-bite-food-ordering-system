
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
  RadialBarChart,
  RadialBar,  
} from "recharts";
import API from "../api";
import "./AdminAnalytics.css";

function AdminAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const response = await API.get("/admin/analytics", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("quickbite_token")}`,
        },
      });

      setAnalytics(response.data.analytics);
      console.log("Daily Sales:", response.data.analytics.daily_sales);
console.log("Monthly Sales:", response.data.analytics.monthly_sales);
console.log("Top Foods:", response.data.analytics.top_foods);
console.log("Order Status:", response.data.analytics.order_status);

    } catch (error) {
      console.error("Analytics error:", error);
      alert(
        error.response?.data?.message ||
          "Unable to load analytics data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return <div className="analytics-loading">Loading analytics...</div>;
  }

  if (!analytics) {
    return <div className="analytics-loading">Analytics unavailable.</div>;
  }

  const overview = analytics.overview;
  const delivery = analytics.delivery_performance;

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <div>
          <span className="analytics-eyebrow">QUICK BITE ADMIN</span>
          <h1>Analytics Dashboard</h1>
          <p>Monitor sales, customers and delivery performance.</p>
        </div>

        <button onClick={fetchAnalytics}>
          Refresh Data
        </button>
      </div>

      <div className="analytics-stats-grid">
        <div className="analytics-stat-card">
          <span>Total Revenue</span>
          <h2>{formatCurrency(overview.total_revenue)}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Total Orders</span>
          <h2>{overview.total_orders}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Paid Orders</span>
          <h2>{overview.paid_orders}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Pending Orders</span>
          <h2>{overview.pending_orders}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Delivered Orders</span>
          <h2>{overview.delivered_orders}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Average Order Value</span>
          <h2>{formatCurrency(overview.average_order_value)}</h2>
        </div>
      </div>

<section className="analytics-section">
  <h2>Daily Sales (Last 7 Days)</h2>

  <div className="analytics-chart">
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={analytics.daily_sales}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip
          formatter={(value) => [
            `₹${Number(value).toLocaleString("en-IN")}`,
            "Revenue",
          ]}
        />
        <Bar
          dataKey="revenue"
          fill="#ed6a24"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
</section>

<section className="analytics-section">
  <h2>Monthly Revenue (Last 6 Months)</h2>

  <div className="analytics-chart">
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={analytics.monthly_sales}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip
          formatter={(value) => [
            `₹${Number(value).toLocaleString("en-IN")}`,
            "Revenue",
          ]}
        />
        <Line
          type="monotone"
          dataKey="revenue"
          stroke="#ed6a24"
          strokeWidth={3}
          dot={{ r: 5 }}
          activeDot={{ r: 7 }}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
</section>

      <div className="analytics-two-column">

<section className="analytics-section">
  <h2>Top-Selling Foods</h2>

  {analytics.top_foods.length === 0 ? (
    <p>No food sales data available yet.</p>
  ) : (
    <div className="analytics-chart">
      <ResponsiveContainer width="100%" height={350}>
        <PieChart>
          <Pie
            data={analytics.top_foods}
            dataKey="total_sold"
            nameKey="food_name"
            cx="50%"
            cy="50%"
            outerRadius={120}
            label={({ name, percent }) =>
              `${name} (${(percent * 100).toFixed(0)}%)`
            }
          >
            {analytics.top_foods.map((food, index) => (
              <Cell
                key={`food-${index}`}
                fill={[
                  "#ed6a24",
                  "#f4a261",
                  "#e9c46a",
                  "#2a9d8f",
                  "#264653",
                ][index % 5]}
              />
            ))}
          </Pie>

          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )}
</section>

        <section className="analytics-section">
          <h2>Top Customers</h2>

          {analytics.top_customers.length === 0 ? (
            <p>No customer orders yet.</p>
          ) : (
            <div className="analytics-list">
              {analytics.top_customers.map((customer, index) => (
                <div className="analytics-list-item" key={customer.id}>
                  <div>
                    <strong>#{index + 1} {customer.name}</strong>
                    <small>{customer.total_orders} orders</small>
                  </div>
                  <strong>{formatCurrency(customer.total_spent)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="analytics-section">
        <h2>Delivery Performance</h2>

        <div className="analytics-delivery-grid">
          <div>
            <span>Total Assignments</span>
            <strong>{delivery.total_assignments}</strong>
          </div>
          <div>
            <span>Delivered</span>
            <strong>{delivery.delivered}</strong>
          </div>
          <div>
            <span>In Progress</span>
            <strong>{delivery.in_progress}</strong>
          </div>
          <div>
            <span>Failed</span>
            <strong>{delivery.failed}</strong>
          </div>
        </div>
      </section>

<section className="analytics-section">
  <h2>Order Status Distribution</h2>

  {analytics.order_status.length === 0 ? (
    <p>No order data available yet.</p>
  ) : (
    <div className="analytics-chart">
      <ResponsiveContainer width="100%" height={350}>
        <RadialBarChart
          innerRadius="20%"
          outerRadius="100%"
          data={analytics.order_status.map((item, index) => ({
            name: item.order_status,
            total: Number(item.total),
            fill: [
              "#ed6a24",
              "#f4a261",
              "#e9c46a",
              "#2a9d8f",
              "#264653",
              "#e76f51",
            ][index % 6],
          }))}
          startAngle={180}
          endAngle={0}
        >
          <RadialBar
            dataKey="total"
            background
            label={{
              position: "insideStart",
              fill: "#fff",
            }}
          />
          <Legend />
          <Tooltip />
        </RadialBarChart>
      </ResponsiveContainer>
    </div>
  )}
</section>
    </div>
  );
}

export default AdminAnalytics;
