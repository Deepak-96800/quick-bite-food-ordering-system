
const express = require("express");
const db = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// GET: Fetch logged-in user's addresses
router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT *
       FROM addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, id DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      addresses: result.rows,
    });
  } catch (error) {
    console.error("Fetch Addresses Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch addresses.",
    });
  }
});

// POST: Add new address
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      recipient_name,
      phone,
      address_line1,
      address_line2,
      city,
      state,
      postal_code,
      country,
      landmark,
      is_default,
    } = req.body;

    if (
      !recipient_name?.trim() ||
      !phone?.trim() ||
      !address_line1?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !postal_code?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required address fields.",
      });
    }

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const makeDefault = is_default === true;

      // If this is the first address, make it default.
      const existing = await client.query(
        "SELECT id FROM addresses WHERE user_id = $1",
        [req.user.id]
      );

      const shouldBeDefault =
        makeDefault || existing.rows.length === 0;

      if (shouldBeDefault) {
        await client.query(
          "UPDATE addresses SET is_default = FALSE WHERE user_id = $1",
          [req.user.id]
        );
      }

      const result = await client.query(
        `INSERT INTO addresses (
          user_id,
          recipient_name,
          phone,
          address_line1,
          address_line2,
          city,
          state,
          postal_code,
          country,
          landmark,
          is_default
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        RETURNING *`,
        [
          req.user.id,
          recipient_name.trim(),
          phone.trim(),
          address_line1.trim(),
          address_line2?.trim() || null,
          city.trim(),
          state.trim(),
          postal_code.trim(),
          country?.trim() || "India",
          landmark?.trim() || null,
          shouldBeDefault,
        ]
      );

      await client.query("COMMIT");

      res.status(201).json({
        success: true,
        message: "Address added successfully.",
        address: result.rows[0],
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Add Address Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to add address.",
    });
  }
});

// PUT: Update an existing address
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const {
      recipient_name,
      phone,
      address_line1,
      address_line2,
      city,
      state,
      postal_code,
      country,
      landmark,
      is_default,
    } = req.body;

    if (
      !recipient_name?.trim() ||
      !phone?.trim() ||
      !address_line1?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !postal_code?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required address fields.",
      });
    }

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const existing = await client.query(
        "SELECT id FROM addresses WHERE id = $1 AND user_id = $2",
        [id, req.user.id]
      );

      if (existing.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Address not found.",
        });
      }

      if (is_default === true) {
        await client.query(
          "UPDATE addresses SET is_default = FALSE WHERE user_id = $1",
          [req.user.id]
        );
      }

      const result = await client.query(
        `UPDATE addresses
         SET recipient_name = $1,
             phone = $2,
             address_line1 = $3,
             address_line2 = $4,
             city = $5,
             state = $6,
             postal_code = $7,
             country = $8,
             landmark = $9,
             is_default = $10
         WHERE id = $11 AND user_id = $12
         RETURNING *`,
        [
          recipient_name.trim(),
          phone.trim(),
          address_line1.trim(),
          address_line2?.trim() || null,
          city.trim(),
          state.trim(),
          postal_code.trim(),
          country?.trim() || "India",
          landmark?.trim() || null,
          is_default === true,
          id,
          req.user.id,
        ]
      );

      await client.query("COMMIT");

      res.json({
        success: true,
        message: "Address updated successfully.",
        address: result.rows[0],
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Update Address Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update address.",
    });
  }
});

// PATCH: Set an address as default
router.patch("/:id/default", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const existing = await client.query(
        "SELECT id FROM addresses WHERE id = $1 AND user_id = $2",
        [id, req.user.id]
      );

      if (existing.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Address not found.",
        });
      }

      await client.query(
        "UPDATE addresses SET is_default = FALSE WHERE user_id = $1",
        [req.user.id]
      );

      const result = await client.query(
        `UPDATE addresses
         SET is_default = TRUE
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [id, req.user.id]
      );

      await client.query("COMMIT");

      res.json({
        success: true,
        message: "Default address updated successfully.",
        address: result.rows[0],
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Set Default Address Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to set default address.",
    });
  }
});

// DELETE: Delete an address
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const existing = await client.query(
        `SELECT id, is_default
         FROM addresses
         WHERE id = $1 AND user_id = $2`,
        [id, req.user.id]
      );

      if (existing.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Address not found.",
        });
      }

      const wasDefault = existing.rows[0].is_default;

      await client.query(
        "DELETE FROM addresses WHERE id = $1 AND user_id = $2",
        [id, req.user.id]
      );

      if (wasDefault) {
        await client.query(
          `UPDATE addresses
           SET is_default = TRUE
           WHERE id = (
             SELECT id
             FROM addresses
             WHERE user_id = $1
             ORDER BY id DESC
             LIMIT 1
           )`,
          [req.user.id]
        );
      }

      await client.query("COMMIT");

      res.json({
        success: true,
        message: "Address deleted successfully.",
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Delete Address Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete address.",
    });
  }
});

module.exports = router;
