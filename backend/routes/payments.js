
const express = require("express");
const crypto = require("crypto");
const db = require("../db");
const razorpay = require("../config/razorpay");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// POST: Create Razorpay payment order
router.post("/create-order", authMiddleware, async (req, res) => {
  try {
    const { order_id } = req.body;

    if (!order_id || !Number.isSafeInteger(Number(order_id)) || Number(order_id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid order ID is required.",
      });
    }

    // Find the order belonging to the logged-in customer.
    const orderResult = await db.query(
      `SELECT *
       FROM orders
       WHERE id = $1 AND user_id = $2`,
      [order_id, req.user.id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderResult.rows[0];

    if (order.payment_status === "Paid") {
      return res.status(400).json({
        success: false,
        message: "This order has already been paid.",
      });
    }

    if (order.order_status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Payment cannot be made for a cancelled order.",
      });
    }

    // Check for an existing pending payment order.
    const existingPayment = await db.query(
      `SELECT *
       FROM payments
       WHERE order_id = $1
         AND status = 'Pending'
         AND provider_order_id IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [order.id]
    );

    if (existingPayment.rows.length > 0) {
      const payment = existingPayment.rows[0];

      return res.json({
        success: true,
        message: "Existing payment order retrieved.",
        key_id: process.env.RAZORPAY_KEY_ID,
        razorpay_order_id: payment.provider_order_id,
        amount: Math.round(Number(payment.amount) * 100),
        currency: payment.currency,
        payment_id: payment.id,
      });
    }

    // Convert rupees into paise.
    const amountInPaise = Math.round(
      Number(order.total_amount) * 100
    );

    if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order amount.",
      });
    }

    // Create an order in Razorpay.
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `qb_order_${order.id}`,
      notes: {
        quickbite_order_id: String(order.id),
        customer_id: String(req.user.id),
      },
    });

    // Save the payment record in PostgreSQL.
    const paymentResult = await db.query(
      `INSERT INTO payments (
        order_id,
        provider,
        provider_order_id,
        amount,
        currency,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id`,
      [
        order.id,
        "Razorpay",
        razorpayOrder.id,
        order.total_amount,
        "INR",
        "Pending",
      ]
    );

    res.status(201).json({
      success: true,
      message: "Payment order created successfully.",
      key_id: process.env.RAZORPAY_KEY_ID,
      razorpay_order_id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      payment_id: paymentResult.rows[0].id,
    });

  } catch (error) {
    console.error("Create Payment Order Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create payment order.",
    });
  }
});


// POST: Verify Razorpay payment
router.post("/verify", authMiddleware, async (req, res) => {
  const {
    order_id,
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
  } = req.body;

  if (
    !order_id ||
    !razorpay_payment_id ||
    !razorpay_order_id ||
    !razorpay_signature
  ) {
    return res.status(400).json({
      success: false,
      message: "Payment verification details are required.",
    });
  }

  try {
    // Confirm that this order belongs to the logged-in user.
    const orderResult = await db.query(
      `SELECT *
       FROM orders
       WHERE id = $1 AND user_id = $2`,
      [order_id, req.user.id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderResult.rows[0];

    // Find the payment record created by our backend.
    const paymentResult = await db.query(
      `SELECT *
       FROM payments
       WHERE order_id = $1
         AND provider_order_id = $2
       LIMIT 1`,
      [order.id, razorpay_order_id]
    );

    if (paymentResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Payment record not found.",
      });
    }

    const payment = paymentResult.rows[0];

    // Build signature using the Razorpay order ID stored in our database.
    const generatedSignature = crypto
      .createHmac(
        "sha256",
        process.env.RAZORPAY_KEY_SECRET
      )
      .update(`${payment.provider_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    // Compare signatures safely.
    const signatureBuffer = Buffer.from(generatedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
      signatureBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(signatureBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature.",
      });
    }

    // Verify the payment directly with Razorpay.
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      razorpayPayment.order_id !== payment.provider_order_id ||
      razorpayPayment.amount !== Math.round(Number(payment.amount) * 100) ||
      razorpayPayment.currency !== payment.currency
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details do not match our order.",
      });
    }

    if (payment.status === "Paid" && order.payment_status === "Paid") {
      if (payment.provider_payment_id !== razorpay_payment_id) {
        return res.status(409).json({
          success: false,
          message: "This order has already been paid with another payment.",
        });
      }

      return res.json({
        success: true,
        message: "Payment was already verified.",
        payment_status: "Paid",
      });
    }

    if (razorpayPayment.status === "failed") {
      await db.query(
        `UPDATE payments
         SET provider_payment_id = $1,
             provider_signature = $2,
             status = 'Failed',
             updated_at = NOW()
         WHERE id = $3`,
        [razorpay_payment_id, razorpay_signature, payment.id]
      );

      await db.query(
        `UPDATE orders
         SET payment_status = 'Failed',
             updated_at = NOW()
         WHERE id = $1`,
        [order.id]
      );

      return res.json({
        success: true,
        message: "Payment failed. You can try again.",
        payment_status: "Failed",
      });
    }

    if (razorpayPayment.status !== "captured") {
      return res.status(202).json({
        success: true,
        message: "Payment is not captured yet. Please wait for confirmation.",
        payment_status: "Pending",
        razorpay_status: razorpayPayment.status,
      });
    }

    // Only captured payments are marked as Paid.
    const client = await db.connect();

    try {
      await client.query("BEGIN");

      await client.query(
        `UPDATE payments
         SET provider_payment_id = $1,
             provider_signature = $2,
             status = 'Paid',
             updated_at = NOW()
         WHERE id = $3`,
        [razorpay_payment_id, razorpay_signature, payment.id]
      );

      await client.query(
        `UPDATE orders
         SET payment_status = 'Paid',
             updated_at = NOW()
         WHERE id = $1`,
        [order.id]
      );

      await client.query("COMMIT");

    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    res.json({
      success: true,
      message: "Payment verified and completed successfully.",
      payment_status: "Paid",
      order_id: order.id,
      razorpay_payment_id,
    });

  } catch (error) {
    console.error("Payment Verification Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify payment.",
    });
  }
});


module.exports = router;
