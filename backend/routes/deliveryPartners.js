
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET: Fetch all delivery partners (Admin only)
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT *
       FROM delivery_partners
       ORDER BY created_at DESC`
    );

    res.json({
      success: true,
      deliveryPartners: result.rows,
    });
  } catch (error) {
    console.error("Fetch Delivery Partners Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch delivery partners.",
    });
  }
});

// POST: Add a delivery partner (Admin only)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      vehicle_type,
      vehicle_number,
    } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: "Name, email and phone are required.",
      });
    }

    const result = await db.query(
      `INSERT INTO delivery_partners
       (name, email, phone, vehicle_type, vehicle_number)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        vehicle_type || null,
        vehicle_number || null,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Delivery partner added successfully.",
      deliveryPartner: result.rows[0],
    });
  } catch (error) {
    console.error("Add Delivery Partner Error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Email or phone number already exists.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to add delivery partner.",
    });
  }
});

// PUT: Update a delivery partner (Admin only)
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      vehicle_type,
      vehicle_number,
    } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: "Name, email and phone are required.",
      });
    }

    const result = await db.query(
      `UPDATE delivery_partners
       SET name = $1,
           email = $2,
           phone = $3,
           vehicle_type = $4,
           vehicle_number = $5,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING *`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        vehicle_type || null,
        vehicle_number || null,
        req.params.id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Delivery partner not found.",
      });
    }

    res.json({
      success: true,
      message: "Delivery partner updated successfully.",
      deliveryPartner: result.rows[0],
    });
  } catch (error) {
    console.error("Update Delivery Partner Error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Email or phone number already exists.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update delivery partner.",
    });
  }
});

// PATCH: Update delivery partner availability (Admin only)
router.patch("/:id/availability", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { is_available } = req.body;

    if (typeof is_available !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "A valid availability status is required.",
      });
    }

    const result = await db.query(
      `UPDATE delivery_partners
       SET is_available = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [is_available, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Delivery partner not found.",
      });
    }

    res.json({
      success: true,
      message: "Availability updated successfully.",
      deliveryPartner: result.rows[0],
    });
  } catch (error) {
    console.error("Update Availability Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update availability.",
    });
  }
});

// DELETE: Remove a delivery partner (Admin only)
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `DELETE FROM delivery_partners
       WHERE id = $1
       RETURNING id`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Delivery partner not found.",
      });
    }

    res.json({
      success: true,
      message: "Delivery partner deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Delivery Partner Error:", error);

    if (error.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "This partner has delivery assignments and cannot be deleted.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to delete delivery partner.",
    });
  }
});

module.exports = router;
