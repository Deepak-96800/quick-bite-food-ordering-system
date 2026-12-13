
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// GET logged-in customer's notifications
router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         id,
         order_id,
         title,
         message,
         is_read,
         created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      notifications: result.rows,
    });
  } catch (error) {
    console.error("Get Notifications Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications.",
    });
  }
});

// GET unread notification count
router.get("/unread-count", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT COUNT(*) AS unread_count
       FROM notifications
       WHERE user_id = $1
       AND is_read = FALSE`,
      [req.user.id]
    );

    res.json({
      success: true,
      unread_count: Number(result.rows[0].unread_count),
    });
  } catch (error) {
    console.error("Unread Notifications Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch unread notification count.",
    });
  }
});

// MARK notification as read
router.patch("/:id/read", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1
       AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    res.json({
      success: true,
      message: "Notification marked as read.",
      notification: result.rows[0],
    });
  } catch (error) {
    console.error("Mark Notification Read Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
});

// MARK ALL notifications as read
router.patch("/read-all", authMiddleware, async (req, res) => {
  try {
    await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1
       AND is_read = FALSE`,
      [req.user.id]
    );

    res.json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (error) {
    console.error("Mark All Notifications Read Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notifications.",
    });
  }
});

module.exports = router;
