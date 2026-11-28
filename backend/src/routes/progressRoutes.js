
import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// All progress routes require authentication
router.use(authMiddleware);

// GET /api/progress
// Retrieve the logged-in learner's lesson progress
router.get("/", async (req, res) => {
  try {
    const [progress] = await pool.execute(
      `SELECT
        lesson_id,
        status,
        completed_at
      FROM learning_progress
      WHERE user_id = ?`,
      [req.user.id]
    );

    return res.json({
      success: true,
      progress,
    });
  } catch (error) {
    console.error("Fetch progress error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve learning progress.",
    });
  }
});

// POST /api/progress
// Save or update a lesson's progress
router.post("/", async (req, res) => {
  try {
    const { lessonId, status } = req.body;

    const validStatuses = [
      "not_started",
      "in_progress",
      "completed",
    ];

if (
  !(
    (typeof lessonId === "number" && Number.isSafeInteger(lessonId)) ||
    (typeof lessonId === "string" && /^[1-9]\d*$/.test(lessonId))
  ) ||
  Number(lessonId) <= 0 ||
  !validStatuses.includes(status)
) {
  return res.status(400).json({
    success: false,
    message: "Invalid lesson ID or progress status.",
  });
}

    const [lessons] = await pool.execute(
      "SELECT id FROM lessons WHERE id = ?",
      [Number(lessonId)]
    );

    if (lessons.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found.",
      });
    }

    await pool.execute(
      `INSERT INTO learning_progress
        (user_id, lesson_id, status, completed_at)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        status = VALUES(status),
        completed_at = VALUES(completed_at)`,
      [
        req.user.id,
        Number(lessonId),
        status,
        status === "completed" ? new Date() : null,
      ]
    );

    return res.json({
      success: true,
      message: "Learning progress saved successfully.",
    });
  } catch (error) {
    console.error("Save progress error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save learning progress.",
    });
  }
});

export default router;
