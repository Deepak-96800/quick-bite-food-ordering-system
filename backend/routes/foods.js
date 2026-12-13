
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET: Fetch all available foods with customer ratings (Public)
router.get("/", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
        f.id,
        f.category_id,
        c.name AS category_name,
        f.name,
        f.description,
        f.price,
        f.image_url,
        f.is_available,
        f.created_at,
        COALESCE(ROUND(AVG(r.rating)::NUMERIC, 1), 0) AS average_rating,
        COUNT(r.id)::INTEGER AS total_reviews
       FROM foods f
       LEFT JOIN categories c ON f.category_id = c.id
       LEFT JOIN reviews r ON r.food_id = f.id
       WHERE f.is_available = TRUE
       GROUP BY f.id, c.name
       ORDER BY f.id DESC`
    );

    res.json({
      success: true,
      foods: result.rows,
    });
  } catch (error) {
    console.error("Fetch Foods Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch foods.",
    });
  }
});

// GET: Fetch single food with customer ratings (Public)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT
        f.id,
        f.category_id,
        c.name AS category_name,
        f.name,
        f.description,
        f.price,
        f.image_url,
        f.is_available,
        f.created_at,
        COALESCE(ROUND(AVG(r.rating)::NUMERIC, 1), 0) AS average_rating,
        COUNT(r.id)::INTEGER AS total_reviews
       FROM foods f
       LEFT JOIN categories c ON f.category_id = c.id
       LEFT JOIN reviews r ON r.food_id = f.id
       WHERE f.id = $1 AND f.is_available = TRUE
       GROUP BY f.id, c.name`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Food item not found.",
      });
    }

    res.json({
      success: true,
      food: result.rows[0],
    });
  } catch (error) {
    console.error("Fetch Food Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch food item.",
    });
  }
});

// POST: Create food (Admin only)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      category_id,
      name,
      description,
      price,
      image_url,
      is_available,
    } = req.body;

    if (!name || !name.trim() || price === undefined || price === null || price === "") {
      return res.status(400).json({
        success: false,
        message: "Food name and price are required.",
      });
    }

    const parsedPrice = Number(price);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number.",
      });
    }

    if (category_id !== undefined && category_id !== null && category_id !== "") {
      const category = await db.query(
        "SELECT id FROM categories WHERE id = $1 AND is_active = TRUE",
        [category_id]
      );

      if (category.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive category.",
        });
      }
    }

    const result = await db.query(
      `INSERT INTO foods
        (category_id, name, description, price, image_url, is_available)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        category_id || null,
        name.trim(),
        description?.trim() || null,
        parsedPrice,
        image_url?.trim() || null,
        is_available === undefined ? true : is_available,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Food created successfully.",
      food: result.rows[0],
    });
  } catch (error) {
    console.error("Create Food Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create food item.",
    });
  }
});

// PUT: Update food (Admin only)
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      category_id,
      name,
      description,
      price,
      image_url,
      is_available,
    } = req.body;

    if (!name || !name.trim() || price === undefined || price === null || price === "") {
      return res.status(400).json({
        success: false,
        message: "Food name and price are required.",
      });
    }

    const parsedPrice = Number(price);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number.",
      });
    }

    if (category_id !== undefined && category_id !== null && category_id !== "") {
      const category = await db.query(
        "SELECT id FROM categories WHERE id = $1 AND is_active = TRUE",
        [category_id]
      );

      if (category.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive category.",
        });
      }
    }

    const result = await db.query(
      `UPDATE foods
       SET category_id = $1,
           name = $2,
           description = $3,
           price = $4,
           image_url = $5,
           is_available = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        category_id || null,
        name.trim(),
        description?.trim() || null,
        parsedPrice,
        image_url?.trim() || null,
        is_available === undefined ? true : is_available,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Food item not found.",
      });
    }

    res.json({
      success: true,
      message: "Food updated successfully.",
      food: result.rows[0],
    });
  } catch (error) {
    console.error("Update Food Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update food item.",
    });
  }
});

// DELETE: Delete food (Admin only)
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `DELETE FROM foods
       WHERE id = $1
       RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Food item not found.",
      });
    }

    res.json({
      success: true,
      message: "Food deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Food Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete food item.",
    });
  }
});

module.exports = router;
