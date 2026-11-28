import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// All lesson routes require authentication
router.use(authMiddleware);

// GET /api/lessons
// Retrieve all available lessons
router.get("/", async (req, res) => {
  try {
    const [lessons] = await pool.query(`
      SELECT
        id,
        slug,
        title,
        topic,
        difficulty,
        order_index
      FROM lessons
      ORDER BY order_index ASC
    `);

    return res.json({
      success: true,
      count: lessons.length,
      lessons,
    });
  } catch (error) {
    console.error("Fetch lessons error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve lessons.",
    });
  }
});

// GET /api/lessons/:slug
// Retrieve an individual lesson
router.get("/:slug", async (req, res) => {
  try {
    const { slug } = req.params;

    const [lessons] = await pool.query(
      `SELECT
        id,
        slug,
        title,
        topic,
        difficulty,
        content,
        order_index,
        created_at
      FROM lessons
      WHERE slug = ?
      LIMIT 1`,
      [slug]
    );

    if (lessons.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found.",
      });
    }

    return res.json({
      success: true,
      lesson: lessons[0],
    });
  } catch (error) {
    console.error("Fetch individual lesson error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve the selected lesson.",
    });
  }
});

export default router;
