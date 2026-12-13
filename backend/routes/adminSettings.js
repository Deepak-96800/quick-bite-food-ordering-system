
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET public restaurant settings (Customer Checkout)
router.get("/public", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT delivery_fee, minimum_order_amount, is_open
       FROM restaurant_settings
       WHERE id = 1`
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Restaurant settings not found.",
      });
    }

    res.json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Get Public Restaurant Settings Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch restaurant settings.",
    });
  }
});

// GET restaurant settings (Admin)
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT *
       FROM restaurant_settings
       WHERE id = 1`
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Restaurant settings not found.",
      });
    }

    res.json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Get Restaurant Settings Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch restaurant settings.",
    });
  }
});

// UPDATE restaurant settings (Admin)
router.put("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      restaurant_name,
      logo_url,
      phone,
      email,
      address,
      delivery_fee,
      minimum_order_amount,
      is_open,
    } = req.body;

    if (!restaurant_name || !restaurant_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Restaurant name is required.",
      });
    }

    if (!Number.isFinite(Number(delivery_fee)) || Number(delivery_fee) < 0) {
      return res.status(400).json({
        success: false,
        message: "Delivery fee must be a valid non-negative amount.",
      });
    }

    if (
      !Number.isFinite(Number(minimum_order_amount)) ||
      Number(minimum_order_amount) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum order amount must be a valid non-negative amount.",
      });
    }

    if (typeof is_open !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Restaurant availability must be true or false.",
      });
    }

    const result = await db.query(
      `UPDATE restaurant_settings
       SET restaurant_name = $1,
           logo_url = $2,
           phone = $3,
           email = $4,
           address = $5,
           delivery_fee = $6,
           minimum_order_amount = $7,
           is_open = $8,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING *`,
      [
        restaurant_name.trim(),
        logo_url || null,
        phone || null,
        email || null,
        address || null,
        Number(delivery_fee),
        Number(minimum_order_amount),
        is_open,
      ]
    );

    res.json({
      success: true,
      message: "Restaurant settings updated successfully.",
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Update Restaurant Settings Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update restaurant settings.",
    });
  }
});

module.exports = router;
