
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// Helper: Fetch order items
const getOrderItems = async (orderId) => {
  const result = await db.query(
    `SELECT id, food_id, food_name, unit_price, quantity, line_total
     FROM order_items
     WHERE order_id = $1
     ORDER BY id`,
    [orderId]
  );

  return result.rows;
};

// POST: Place a new order (Customer)
router.post("/", authMiddleware, async (req, res) => {
  const { address_id, items } = req.body;

  if (!address_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Delivery address and at least one food item are required.",
    });
  }

  // Validate and combine duplicate food IDs.
  const quantities = new Map();

  for (const item of items) {
    const foodId = Number(item.food_id);
    const quantity = Number(item.quantity);

    if (
      !Number.isSafeInteger(foodId) ||
      foodId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Each food item must have a valid ID and quantity between 1 and 100.",
      });
    }

    quantities.set(
      foodId,
      (quantities.get(foodId) || 0) + quantity
    );

    if (quantities.get(foodId) > 100) {
      return res.status(400).json({
        success: false,
        message: "Maximum quantity per food item is 100.",
      });
    }
  }

  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // Fetch restaurant settings.
    const settingsResult = await client.query(
      `SELECT delivery_fee, minimum_order_amount, is_open
       FROM restaurant_settings
       WHERE id = 1
       FOR SHARE`
    );

    if (settingsResult.rows.length === 0) {
      throw new Error("Restaurant settings not found.");
    }

    const settings = settingsResult.rows[0];

    // Check whether the restaurant is accepting orders.
    if (!settings.is_open) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Sorry! The restaurant is currently closed and not accepting orders.",
      });
    }

    const deliveryFee = Number(settings.delivery_fee);
    const minimumOrderAmount = Number(settings.minimum_order_amount);

    // Validate the customer's delivery address.
    const addressResult = await client.query(
      `SELECT *
       FROM addresses
       WHERE id = $1 AND user_id = $2`,
      [address_id, req.user.id]
    );

    if (addressResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid delivery address.",
      });
    }

    const address = addressResult.rows[0];
    const orderItems = [];
    let subtotal = 0;

    // Fetch actual food prices from the database.
    for (const [foodId, quantity] of quantities) {
      const foodResult = await client.query(
        `SELECT id, name, price
         FROM foods
         WHERE id = $1 AND is_available = TRUE
         FOR SHARE`,
        [foodId]
      );

      if (foodResult.rows.length === 0) {
        throw new Error(`Food item ${foodId} is unavailable.`);
      }

      const food = foodResult.rows[0];
      const unitPrice = Number(food.price);
      const lineTotal = Number((unitPrice * quantity).toFixed(2));

      subtotal += lineTotal;

      orderItems.push({
        food_id: food.id,
        food_name: food.name,
        unit_price: unitPrice,
        quantity,
        line_total: lineTotal,
      });
    }

    subtotal = Number(subtotal.toFixed(2));

    // Enforce the minimum order amount.
    if (subtotal < minimumOrderAmount) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: `Minimum order amount is ₹${minimumOrderAmount.toFixed(2)}. Your current subtotal is ₹${subtotal.toFixed(2)}.`,
      });
    }

    // Calculate delivery fee and final amount using database settings.
    const discount = 0;
    const totalAmount = Number(
      (subtotal + deliveryFee - discount).toFixed(2)
    );

    const deliveryAddress = [
      address.address_line1,
      address.address_line2,
      address.landmark,
    ]
      .filter(Boolean)
      .join(", ");

    // Create the main order.
    const orderResult = await client.query(
      `INSERT INTO orders (
        user_id,
        address_id,
        delivery_name,
        delivery_phone,
        delivery_address,
        delivery_city,
        delivery_state,
        delivery_postal_code,
        subtotal,
        delivery_fee,
        discount,
        total_amount
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *`,
      [
        req.user.id,
        address.id,
        address.recipient_name,
        address.phone,
        deliveryAddress,
        address.city,
        address.state,
        address.postal_code,
        subtotal,
        deliveryFee,
        discount,
        totalAmount,
      ]
    );

    const order = orderResult.rows[0];

    // Save all items belonging to this order.
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id,
          food_id,
          food_name,
          unit_price,
          quantity,
          line_total
        )
        VALUES ($1,$2,$3,$4,$5,$6)`,
        [
          order.id,
          item.food_id,
          item.food_name,
          item.unit_price,
          item.quantity,
          item.line_total,
        ]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      order: {
        ...order,
        items: orderItems,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Place Order Error:", error);

    if (error.message.includes("is unavailable")) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to place order.",
    });
  } finally {
    client.release();
  }
});

// GET: Customer's order history
router.get("/my-orders", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT *
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    const orders = await Promise.all(
      result.rows.map(async (order) => ({
        ...order,
        items: await getOrderItems(order.id),
      }))
    );

    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("My Orders Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch your orders.",
    });
  }
});

// GET: All orders (Admin only)
router.get(
  "/admin/all",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const result = await db.query(
        `SELECT
          o.*,
          u.name AS customer_name,
          u.email AS customer_email
         FROM orders o
         JOIN users u ON o.user_id = u.id
         ORDER BY o.created_at DESC`
      );

      const orders = await Promise.all(
        result.rows.map(async (order) => ({
          ...order,
          items: await getOrderItems(order.id),
        }))
      );

      res.json({
        success: true,
        orders,
      });
    } catch (error) {
      console.error("Admin Orders Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch all orders.",
      });
    }
  }
);

// GET: Single order (Belonging to logged-in user)
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT *
       FROM orders
       WHERE id = $1 AND user_id = $2`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = result.rows[0];
    order.items = await getOrderItems(order.id);

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Single Order Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch order.",
    });
  }
});


// PATCH: Update order status (Admin only)
router.patch(
  "/:id/status",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { order_status } = req.body;

      const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Preparing",
        "Out for Delivery",
        "Delivered",
        "Cancelled",
      ];

      if (!allowedStatuses.includes(order_status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status.",
          allowedStatuses,
        });
      }

      // Fetch existing order
      const existingOrder = await db.query(
        `SELECT id, user_id, order_status
         FROM orders
         WHERE id = $1`,
        [id]
      );

      if (existingOrder.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }

      const order = existingOrder.rows[0];

      // Check whether status actually changed
      if (order.order_status === order_status) {
        return res.json({
          success: true,
          message: "Order status is already " + order_status + ".",
          order,
        });
      }

      // Update order status
      const result = await db.query(
        `UPDATE orders
         SET order_status = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [order_status, id]
      );

      const statusMessages = {
        Pending: "Your order is waiting for confirmation.",
        Confirmed: "Your order has been confirmed by the restaurant.",
        Preparing: "Your delicious food is being prepared.",
        "Out for Delivery": "Your order is on its way!",
        Delivered: "Your order has been delivered. Enjoy your meal!",
        Cancelled: "Your order has been cancelled.",
      };

      // Create customer notification
      await db.query(
        `INSERT INTO notifications
         (user_id, order_id, title, message)
         VALUES ($1, $2, $3, $4)`,
        [
          order.user_id,
          order.id,
          `Order ${order_status}`,
          statusMessages[order_status],
        ]
      );

      res.json({
        success: true,
        message: "Order status updated and customer notified successfully.",
        order: result.rows[0],
      });
    } catch (error) {
      console.error("Update Order Status Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to update order status.",
      });
    }
  }
);


module.exports = router;
