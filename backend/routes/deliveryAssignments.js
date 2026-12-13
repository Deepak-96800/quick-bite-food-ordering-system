
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET: Fetch orders awaiting delivery assignment (Admin only)
router.get(
  "/available-orders",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const result = await db.query(
        `SELECT
          o.id,
          o.user_id,
          o.delivery_name,
          o.delivery_phone,
          o.delivery_address,
          o.delivery_city,
          o.delivery_state,
          o.delivery_postal_code,
          o.total_amount,
          o.order_status,
          o.payment_status,
          o.created_at,
          u.name AS customer_name,
          u.email AS customer_email
         FROM orders o
         JOIN users u ON u.id = o.user_id
         LEFT JOIN delivery_assignments da ON da.order_id = o.id
         WHERE da.id IS NULL
           AND o.order_status IN ('Confirmed', 'Preparing')
         ORDER BY o.created_at ASC`
      );

      res.json({
        success: true,
        orders: result.rows,
      });
    } catch (error) {
      console.error("Available Orders Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch available orders.",
      });
    }
  }
);

// GET: Fetch all delivery assignments (Admin only)
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
        da.*,
        o.total_amount,
        o.order_status,
        o.payment_status,
        o.delivery_name,
        o.delivery_phone,
        o.delivery_address,
        o.delivery_city,
        u.name AS customer_name,
        dp.name AS partner_name,
        dp.phone AS partner_phone,
        dp.vehicle_type,
        dp.vehicle_number
       FROM delivery_assignments da
       JOIN orders o ON o.id = da.order_id
       JOIN users u ON u.id = o.user_id
       JOIN delivery_partners dp ON dp.id = da.delivery_partner_id
       ORDER BY da.created_at DESC`
    );

    res.json({
      success: true,
      assignments: result.rows,
    });
  } catch (error) {
    console.error("Fetch Assignments Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch delivery assignments.",
    });
  }
});

// POST: Assign a delivery partner to an order (Admin only)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  const { order_id, delivery_partner_id } = req.body;

  if (!order_id || !delivery_partner_id) {
    return res.status(400).json({
      success: false,
      message: "Order ID and delivery partner ID are required.",
    });
  }

  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // Lock the order to prevent simultaneous assignments.
    const orderResult = await client.query(
      `SELECT id, order_status
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [order_id]
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderResult.rows[0];

    if (!["Confirmed", "Preparing"].includes(order.order_status)) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "This order is not ready for delivery assignment.",
      });
    }

    const existingAssignment = await client.query(
      `SELECT id
       FROM delivery_assignments
       WHERE order_id = $1`,
      [order_id]
    );

    if (existingAssignment.rows.length > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "This order already has a delivery partner.",
      });
    }

    // Lock and check the delivery partner.
    const partnerResult = await client.query(
      `SELECT id, name, is_available
       FROM delivery_partners
       WHERE id = $1
       FOR UPDATE`,
      [delivery_partner_id]
    );

    if (partnerResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Delivery partner not found.",
      });
    }

    if (!partnerResult.rows[0].is_available) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "This delivery partner is unavailable.",
      });
    }

    const assignmentResult = await client.query(
      `INSERT INTO delivery_assignments
       (order_id, delivery_partner_id)
       VALUES ($1, $2)
       RETURNING *`,
      [order_id, delivery_partner_id]
    );

    // Mark partner as unavailable while assigned.
    await client.query(
      `UPDATE delivery_partners
       SET is_available = FALSE,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [delivery_partner_id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Delivery partner assigned successfully.",
      assignment: assignmentResult.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Assign Delivery Partner Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to assign delivery partner.",
    });
  } finally {
    client.release();
  }
});

// PATCH: Update delivery progress (Admin only)
router.patch("/:id/status", authMiddleware, adminMiddleware, async (req, res) => {
  const { delivery_status } = req.body;

  const allowedStatuses = [
    "Assigned",
    "Picked Up",
    "Out for Delivery",
    "Delivered",
    "Failed",
  ];

  if (!allowedStatuses.includes(delivery_status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid delivery status.",
      allowedStatuses,
    });
  }

  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const assignmentResult = await client.query(
      `SELECT *
       FROM delivery_assignments
       WHERE id = $1
       FOR UPDATE`,
      [req.params.id]
    );

    if (assignmentResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    const assignment = assignmentResult.rows[0];

    if (["Delivered", "Failed"].includes(assignment.delivery_status)) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "This delivery has already been completed.",
      });
    }


const updatedResult = await client.query(
  `UPDATE delivery_assignments
   SET delivery_status = $1::VARCHAR(50),
       picked_up_at = CASE
         WHEN $1::VARCHAR(50) = 'Picked Up'
         THEN COALESCE(picked_up_at, CURRENT_TIMESTAMP)
         ELSE picked_up_at
       END,
       delivered_at = CASE
         WHEN $1::VARCHAR(50) = 'Delivered'
         THEN CURRENT_TIMESTAMP
         ELSE delivered_at
       END,
       updated_at = CURRENT_TIMESTAMP
   WHERE id = $2
   RETURNING *`,
  [delivery_status, req.params.id]
);


    // Keep customer order tracking synchronized.
    if (delivery_status === "Picked Up") {
      await client.query(
        `UPDATE orders
         SET order_status = 'Preparing',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [assignment.order_id]
      );
    }

    if (delivery_status === "Out for Delivery") {
      await client.query(
        `UPDATE orders
         SET order_status = 'Out for Delivery',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [assignment.order_id]
      );
    }

    if (delivery_status === "Delivered") {
      await client.query(
        `UPDATE orders
         SET order_status = 'Delivered',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [assignment.order_id]
      );
    }

    // Make the partner available again after delivery completion.
    if (["Delivered", "Failed"].includes(delivery_status)) {
      await client.query(
        `UPDATE delivery_partners
         SET is_available = TRUE,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [assignment.delivery_partner_id]
      );
    }

    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Delivery status updated successfully.",
      assignment: updatedResult.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update Delivery Status Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update delivery status.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
