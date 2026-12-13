
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET: Admin Analytics Dashboard
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const [
      overviewResult,
      dailySalesResult,
      monthlySalesResult,
      topFoodsResult,
      topCustomersResult,
      deliveryResult,
      orderStatusResult,
    ] = await Promise.all([
      // Overall statistics
      db.query(`
        SELECT
          COUNT(*)::INTEGER AS total_orders,
          COUNT(*) FILTER (
            WHERE payment_status = 'Paid'
          )::INTEGER AS paid_orders,
          COUNT(*) FILTER (
            WHERE order_status = 'Pending'
          )::INTEGER AS pending_orders,
          COUNT(*) FILTER (
            WHERE order_status = 'Delivered'
          )::INTEGER AS delivered_orders,
          COALESCE(SUM(total_amount) FILTER (
            WHERE payment_status = 'Paid'
          ), 0) AS total_revenue,
          COALESCE(AVG(total_amount) FILTER (
            WHERE payment_status = 'Paid'
          ), 0) AS average_order_value
        FROM orders
      `),

      // Daily sales for the last 7 days
      db.query(`
        SELECT
          TO_CHAR(days.sale_date, 'DD Mon') AS date,
          COALESCE(SUM(o.total_amount), 0) AS revenue,
          COUNT(o.id)::INTEGER AS orders
        FROM generate_series(
          CURRENT_DATE - INTERVAL '6 days',
          CURRENT_DATE,
          INTERVAL '1 day'
        ) AS days(sale_date)
        LEFT JOIN orders o
          ON DATE(o.created_at) = days.sale_date
          AND o.payment_status = 'Paid'
        GROUP BY days.sale_date
        ORDER BY days.sale_date
      `),

      // Monthly sales for the last 6 months
      db.query(`
        SELECT
          TO_CHAR(months.sale_month, 'Mon YYYY') AS month,
          COALESCE(SUM(o.total_amount), 0) AS revenue,
          COUNT(o.id)::INTEGER AS orders
        FROM generate_series(
          DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
          DATE_TRUNC('month', CURRENT_DATE),
          INTERVAL '1 month'
        ) AS months(sale_month)
        LEFT JOIN orders o
          ON DATE_TRUNC('month', o.created_at) = months.sale_month
          AND o.payment_status = 'Paid'
        GROUP BY months.sale_month
        ORDER BY months.sale_month
      `),

      // Best-selling foods
      db.query(`
        SELECT
          oi.food_name,
          SUM(oi.quantity)::INTEGER AS total_sold,
          SUM(oi.line_total) AS total_revenue
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.payment_status = 'Paid'
        GROUP BY oi.food_name
        ORDER BY total_sold DESC
        LIMIT 5
      `),

      // Top customers
      db.query(`
        SELECT
          u.id,
          u.name,
          u.email,
          COUNT(o.id)::INTEGER AS total_orders,
          COALESCE(SUM(o.total_amount) FILTER (
            WHERE o.payment_status = 'Paid'
          ), 0) AS total_spent
        FROM users u
        JOIN orders o ON o.user_id = u.id
        WHERE u.is_admin = FALSE
        GROUP BY u.id, u.name, u.email
        ORDER BY total_spent DESC
        LIMIT 5
      `),

      // Delivery performance
      db.query(`
        SELECT
          COUNT(*)::INTEGER AS total_assignments,
          COUNT(*) FILTER (
            WHERE delivery_status = 'Delivered'
          )::INTEGER AS delivered,
          COUNT(*) FILTER (
            WHERE delivery_status = 'Failed'
          )::INTEGER AS failed,
          COUNT(*) FILTER (
            WHERE delivery_status IN (
              'Assigned',
              'Picked Up',
              'Out for Delivery'
            )
          )::INTEGER AS in_progress
        FROM delivery_assignments
      `),

      // Order status breakdown
      db.query(`
        SELECT
          order_status,
          COUNT(*)::INTEGER AS total
        FROM orders
        GROUP BY order_status
        ORDER BY total DESC
      `),
    ]);

    res.json({
      success: true,
      analytics: {
        overview: overviewResult.rows[0],
        daily_sales: dailySalesResult.rows,
        monthly_sales: monthlySalesResult.rows,
        top_foods: topFoodsResult.rows,
        top_customers: topCustomersResult.rows,
        delivery_performance: deliveryResult.rows[0],
        order_status: orderStatusResult.rows,
      },
    });
  } catch (error) {
    console.error("Admin Analytics Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch analytics data.",
    });
  }
});

module.exports = router;
