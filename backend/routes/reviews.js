
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();


// ADMIN: GET all customer reviews
router.get(
  "/admin/all",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const result = await db.query(
        `SELECT
           r.id,
           r.user_id,
           r.food_id,
           r.order_id,
           r.rating,
           r.comment,
           r.created_at,
           r.updated_at,
           u.name AS customer_name,
           f.name AS food_name,
           f.image_url
         FROM reviews r
         JOIN users u ON u.id = r.user_id
         JOIN foods f ON f.id = r.food_id
         ORDER BY r.created_at DESC`
      );

      const summary = await db.query(
        `SELECT
           COUNT(*) AS total_reviews,
           COALESCE(ROUND(AVG(rating)::NUMERIC, 1), 0) AS average_rating,
           COUNT(*) FILTER (WHERE rating = 5) AS five_star,
           COUNT(*) FILTER (WHERE rating = 4) AS four_star,
           COUNT(*) FILTER (WHERE rating = 3) AS three_star,
           COUNT(*) FILTER (WHERE rating = 2) AS two_star,
           COUNT(*) FILTER (WHERE rating = 1) AS one_star
         FROM reviews`
      );

      res.json({
        success: true,
        summary: summary.rows[0],
        reviews: result.rows,
      });
    } catch (error) {
      console.error("Admin Fetch Reviews Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch customer reviews.",
      });
    }
  }
);

// ADMIN: DELETE any customer review
router.delete(
  "/admin/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const result = await db.query(
        `DELETE FROM reviews
         WHERE id = $1
         RETURNING id`,
        [req.params.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Review not found.",
        });
      }

      res.json({
        success: true,
        message: "Review deleted successfully.",
      });
    } catch (error) {
      console.error("Admin Delete Review Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to delete review.",
      });
    }
  }
);


// SUBMIT a food review
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { order_id, food_id, rating, comment } = req.body;

    if (!order_id || !food_id) {
      return res.status(400).json({
        success: false,
        message: "Order ID and food ID are required.",
      });
    }

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    // Check whether the customer purchased this food
    // and the order has been delivered.
    const orderCheck = await db.query(
      `SELECT o.id
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.id = $1
       AND o.user_id = $2
       AND oi.food_id = $3
       AND o.order_status = 'Delivered'`,
      [order_id, req.user.id, food_id]
    );

    if (orderCheck.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "You can only review food from your delivered orders.",
      });
    }

    const result = await db.query(
      `INSERT INTO reviews
       (user_id, food_id, order_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        req.user.id,
        food_id,
        order_id,
        Number(rating),
        comment?.trim() || null,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      review: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this food in this order.",
      });
    }

    console.error("Submit Review Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit review.",
    });
  }
});

// GET logged-in customer's reviews
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         r.*,
         f.name AS food_name,
         f.image_url
       FROM reviews r
       JOIN foods f ON f.id = r.food_id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      reviews: result.rows,
    });
  } catch (error) {
    console.error("Get My Reviews Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch your reviews.",
    });
  }
});

// GET reviews for a particular food
router.get("/food/:foodId", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         r.id,
         r.food_id,
         r.rating,
         r.comment,
         r.created_at,
         u.name AS customer_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.food_id = $1
       ORDER BY r.created_at DESC`,
      [req.params.foodId]
    );

    const summary = await db.query(
      `SELECT
         COUNT(*) AS total_reviews,
         COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS average_rating
       FROM reviews
       WHERE food_id = $1`,
      [req.params.foodId]
    );

    res.json({
      success: true,
      summary: summary.rows[0],
      reviews: result.rows,
    });
  } catch (error) {
    console.error("Get Food Reviews Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch food reviews.",
    });
  }
});

// UPDATE customer's own review
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    const result = await db.query(
      `UPDATE reviews
       SET rating = $1,
           comment = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       AND user_id = $4
       RETURNING *`,
      [
        Number(rating),
        comment?.trim() || null,
        req.params.id,
        req.user.id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    res.json({
      success: true,
      message: "Review updated successfully.",
      review: result.rows[0],
    });
  } catch (error) {
    console.error("Update Review Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update review.",
    });
  }
});

// DELETE customer's own review
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `DELETE FROM reviews
       WHERE id = $1
       AND user_id = $2
       RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    res.json({
      success: true,
      message: "Review deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Review Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete review.",
    });
  }
});

module.exports = router;
