
import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";
import rateLimit from "express-rate-limit";

const router = express.Router();


const quizSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many quiz submissions. Please try again after 15 minutes.",
  },
});


router.use(authMiddleware);

// GET /api/quizzes
// Retrieve quiz questions without exposing correct answers.
router.get("/", async (req, res) => {
  try {
    const { topic, difficulty, lessonId } = req.query;

    let sql = `
      SELECT id, lesson_id, topic, difficulty,
             question_type, question_text, options
      FROM quiz_questions
      WHERE 1 = 1
    `;

    const params = [];

    if (topic) {
      sql += " AND topic = ?";
      params.push(topic);
    }

    if (difficulty) {
      sql += " AND difficulty = ?";
      params.push(difficulty);
    }

    if (lessonId) {
      sql += " AND lesson_id = ?";
      params.push(lessonId);
    }

    sql += " ORDER BY id ASC";

    const [questions] = await pool.execute(sql, params);

    return res.json({
      success: true,
      count: questions.length,
      questions,
    });
  } catch (error) {
    console.error("Fetch quizzes error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve quiz questions.",
    });
  }
});




// GET /api/quizzes/history
router.get("/history", async (req, res) => {
  try {
    const [attempts] = await pool.execute(
      `SELECT id, score, total, completed_at
       FROM quiz_attempts
       WHERE user_id = ?
       ORDER BY completed_at DESC`,
      [req.user.id]
    );

    return res.json({
      success: true,
      attempts,
    });
  } catch (error) {
    console.error("Fetch quiz history error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve quiz history.",
    });
  }
});



// POST /api/quizzes/submit
// Evaluate answers and save the quiz attempt.
router.post("/submit", quizSubmitLimiter, async (req, res) => {
const { answers, lessonId = null } = req.body;

let connection;
let transactionStarted = false;

try {
if (
  lessonId !== null &&
  (!Number.isInteger(Number(lessonId)) || Number(lessonId) <= 0)
) {
  return res.status(400).json({
    success: false,
    message: "Invalid lesson ID.",
  });
}
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please submit at least one answer.",
      });
    }

if (
  answers.length > 50 ||
  answers.some(
    (answer) =>
      !answer ||
      typeof answer !== "object" ||
      Array.isArray(answer) ||
      !Number.isInteger(Number(answer.questionId)) ||
      Number(answer.questionId) <= 0 ||
      typeof answer.answer !== "string" ||
      answer.answer.length > 500
  )
) {
  return res.status(400).json({
    success: false,
    message: "Invalid quiz answers.",
  });
}

    const questionIds = answers.map((answer) =>
      Number(answer.questionId)
    );

    if (new Set(questionIds).size !== questionIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate question answers are not allowed.",
      });
    }

    connection = await pool.getConnection();

    const placeholders = questionIds.map(() => "?").join(",");

    const [questions] = await connection.execute(
      `SELECT id, correct_answer, explanation
       FROM quiz_questions
       WHERE id IN (${placeholders})`,
      questionIds
    );

    if (questions.length !== answers.length) {
      return res.status(400).json({
        success: false,
        message: "One or more quiz questions do not exist.",
      });
    }

    const questionMap = new Map(
      questions.map((question) => [Number(question.id), question])
    );

    const results = answers.map((answer) => {
      const question = questionMap.get(Number(answer.questionId));

      const isCorrect =
        answer.answer.trim().toLowerCase() ===
        question.correct_answer.trim().toLowerCase();

      return {
        questionId: Number(answer.questionId),
        userAnswer: answer.answer,
        correctAnswer: question.correct_answer,
        isCorrect,
        explanation: question.explanation,
      };
    });

    const score = results.filter((result) => result.isCorrect).length;
    const total = results.length;

await connection.beginTransaction();
transactionStarted = true;
    const [attempt] = await connection.execute(
      `INSERT INTO quiz_attempts
       (user_id, lesson_id, score, total)
       VALUES (?, ?, ?, ?)`,
      [req.user.id, lessonId, score, total]
    );

    for (const result of results) {
      await connection.execute(
        `INSERT INTO quiz_attempt_answers
         (attempt_id, question_id, user_answer, is_correct)
         VALUES (?, ?, ?, ?)`,
        [
          attempt.insertId,
          result.questionId,
          result.userAnswer,
          result.isCorrect,
        ]
      );
    }

await connection.commit();
transactionStarted = false;

    return res.json({
      success: true,
      attemptId: attempt.insertId,
      score,
      total,
      percentage: Math.round((score / total) * 100),
      results,
    });
} catch (error) {
  if (connection && transactionStarted) {
    await connection.rollback();
  }

  console.error("Submit quiz error:", error.message);

  return res.status(500).json({
    success: false,
    message: "Unable to submit quiz.",
  });
} finally {
  if (connection) {
    connection.release();
  }
}
});

export default router;
