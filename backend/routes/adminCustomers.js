
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET: Fetch all customers (Admin only)
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
        u.id,
        u.name,
        u.email,
        u.created_at,
        COUNT(o.id)::INTEGER AS total_orders
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.is_admin = FALSE
       GROUP BY u.id, u.name, u.email, u.created_at
       ORDER BY u.created_at DESC`
    );

    res.json({
      success: true,
      customers: result.rows,
    });
  } catch (error) {
    console.error("Fetch Admin Customers Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch customers.",
    });
  }
});


// GET: Fetch individual customer details and order history (Admin only)
router.get("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const customerResult = await db.query(
      `SELECT id, name, email, created_at
       FROM users
       WHERE id = $1 AND is_admin = FALSE`,
      [id]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const ordersResult = await db.query(
      `SELECT
        o.id,
        o.subtotal,
        o.delivery_fee,
        o.discount,
        o.total_amount,
        o.order_status,
        o.payment_status,
        o.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'food_name', oi.food_name,
              'unit_price', oi.unit_price,
              'quantity', oi.quantity,
              'line_total', oi.line_total
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'
        ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      customer: customerResult.rows[0],
      orders: ordersResult.rows,
    });
  } catch (error) {
    console.error("Fetch Customer Details Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch customer details.",
    });
  }
});


module.exports = router;
