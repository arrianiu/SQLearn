
import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// GET /api/dashboard
router.get("/", async (req, res) => {
  try {
    const userId = req.user.id;

    // Lesson statistics
    const [[lessons]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM lessons`
    );

    const [[progress]] = await pool.execute(
      `SELECT
         COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed,
         COUNT(CASE WHEN status = 'in_progress' THEN 1 END) AS inProgress
       FROM learning_progress
       WHERE user_id = ?`,
      [userId]
    );

    const totalLessons = Number(lessons.total);
    const completedLessons = Number(progress.completed);
    const lessonsInProgress = Number(progress.inProgress);

const learningProgress = totalLessons > 0
  ? Math.min(
      100,
      Math.round((completedLessons / totalLessons) * 100)
    )
  : 0;

    // Quiz statistics
    const [[quizzes]] = await pool.execute(
      `SELECT
         COUNT(*) AS total,
         COALESCE(ROUND(AVG(score / NULLIF(total, 0) * 100)), 0)
           AS average_score
       FROM quiz_attempts
       WHERE user_id = ?`,
      [userId]
    );

    // Recent quiz activity
    const [recentQuizzes] = await pool.execute(
      `SELECT id, score, total, completed_at
       FROM quiz_attempts
       WHERE user_id = ?
       ORDER BY completed_at DESC
       LIMIT 5`,
      [userId]
    );

    return res.json({
      success: true,
      dashboard: {
        totalLessons,
        completedLessons,
        lessonsInProgress,
        learningProgress,
        totalQuizzes: Number(quizzes.total),
        averageQuizScore: Number(quizzes.average_score),
        recentQuizzes,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard data.",
    });
  }
});

export default router;
