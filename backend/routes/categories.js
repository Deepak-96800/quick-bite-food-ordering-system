
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET: Fetch active categories (Public API)
router.get("/", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, image_url, is_active, created_at
       FROM categories
       WHERE is_active = TRUE
       ORDER BY id DESC`
    );

    res.json({
      success: true,
      categories: result.rows,
    });
  } catch (error) {
    console.error("Fetch Categories Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch categories.",
    });
  }
});

// POST: Create category (Admin only)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, image_url } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const result = await db.query(
      `INSERT INTO categories (name, image_url)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), image_url?.trim() || null]
    );

    res.status(201).json({
      success: true,
      message: "Category created successfully.",
      category: result.rows[0],
    });
  } catch (error) {
    console.error("Create Category Error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Category already exists.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to create category.",
    });
  }
});

// PUT: Update category (Admin only)
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, image_url } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const result = await db.query(
      `UPDATE categories
       SET name = $1, image_url = $2
       WHERE id = $3
       RETURNING *`,
      [name.trim(), image_url?.trim() || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    res.json({
      success: true,
      message: "Category updated successfully.",
      category: result.rows[0],
    });
  } catch (error) {
    console.error("Update Category Error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Category name already exists.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update category.",
    });
  }
});

// DELETE: Delete category (Admin only)
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `DELETE FROM categories
       WHERE id = $1
       RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    res.json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Category Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete category.",
    });
  }
});

module.exports = router;
