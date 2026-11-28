
import express from "express";
import pool from "../config/db.js";
import practicePool from "../config/practiceDb.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { parseSQL } from "../parser/parser.js";

const router = express.Router();

const MAX_QUERY_LENGTH = 5000;
const MAX_RESULT_ROWS = 500;
const QUERY_TIMEOUT = 10000;

// Execute a SELECT query with a maximum result limit and timeout
const executeLimitedQuery = async (query) => {
  // Remove the optional trailing semicolon accepted by the parser
  const cleanQuery = query.trim().replace(/;$/, "");

  const [rows] = await practicePool.query({
    sql: `
      SELECT *
      FROM (${cleanQuery}) AS sqlearn_limited_result
      LIMIT ${MAX_RESULT_ROWS + 1}
    `,
    timeout: QUERY_TIMEOUT,
  });

  if (rows.length > MAX_RESULT_ROWS) {
    throw new Error("RESULT_LIMIT_EXCEEDED");
  }

  return rows;
};

// All exercise routes require authentication
router.use(authMiddleware);

// GET /api/exercises
// Retrieve all available exercises
router.get("/", async (req, res) => {
  try {
    const [exercises] = await pool.execute(
      `SELECT
        id,
        title,
        description,
        difficulty,
        topic,
        hint,
        order_index
      FROM exercises
      ORDER BY order_index ASC`
    );

    return res.json({
      success: true,
      count: exercises.length,
      exercises,
    });
  } catch (error) {
    console.error("Fetch exercises error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve exercises.",
    });
  }
});

// GET /api/exercises/:id
// Retrieve an individual exercise
router.get("/:id", async (req, res) => {
  try {
    const exerciseId = Number(req.params.id);

    if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid exercise ID.",
      });
    }

    const [exercises] = await pool.execute(
      `SELECT
        id,
        title,
        description,
        difficulty,
        topic,
        hint,
        explanation
      FROM exercises
      WHERE id = ?
      LIMIT 1`,
      [exerciseId]
    );

    if (exercises.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Exercise not found.",
      });
    }

    return res.json({
      success: true,
      exercise: exercises[0],
    });
  } catch (error) {
    console.error("Fetch individual exercise error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve the selected exercise.",
    });
  }
});

// POST /api/exercises/:id/check
// Check a learner's SQL answer
router.post("/:id/check", async (req, res) => {
  try {
    const exerciseId = Number(req.params.id);
    const { query } = req.body;

    if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid exercise ID.",
      });
    }

    if (
  !query ||
  typeof query !== "string" ||
  query.trim().length > MAX_QUERY_LENGTH
) {

      return res.status(400).json({
        success: false,
        message: "Please provide a valid SQL query (maximum 5000 characters).",
      });
    }

    const normalizedQuery = query.trim();

    // Validate learner query using the CFG parser
    try {
      const ast = parseSQL(normalizedQuery);

      if (ast.type !== "SELECT") {
        return res.status(403).json({
          success: false,
          message: "Only SELECT queries are allowed.",
        });
      }
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: "SQL syntax validation failed.",
        error: error.message,
      });
    }

    // Retrieve the exercise reference solution
    const [exercises] = await pool.execute(
      `SELECT expected_query, explanation
       FROM exercises
       WHERE id = ?
       LIMIT 1`,
      [exerciseId]
    );

    if (exercises.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Exercise not found.",
      });
    }

    const exercise = exercises[0];

    // Execute learner query
const learnerRows = await executeLimitedQuery(normalizedQuery);


    // Execute reference solution
    const expectedRows = await executeLimitedQuery(
  exercise.expected_query
);

    // Compare results without depending on row order
    const sortRows = (rows) =>
      rows
        .map((row) =>
          JSON.stringify(
            Object.keys(row)
              .sort()
              .map((key) => [key, row[key]])
          )
        )
        .sort();

    const learnerResults = sortRows(learnerRows);
    const expectedResults = sortRows(expectedRows);

    const isCorrect =
      JSON.stringify(learnerResults) ===
      JSON.stringify(expectedResults);

    return res.json({
      success: true,
      isCorrect,
      message: isCorrect
        ? "Excellent! Your query produced the expected results."
        : "Not quite! Your query produced different results. Try again.",
      explanation: isCorrect ? exercise.explanation : null,
    });
} catch (error) {
  console.error("Check exercise error:", error.message);

  // The learner's query returned too many rows
  if (error.message === "RESULT_LIMIT_EXCEEDED") {
    return res.status(400).json({
      success: false,
      message: "Your query returned too many rows. Please refine your query.",
    });
  }

  // Database connection or server-side errors
  const serverErrorCodes = [
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "PROTOCOL_CONNECTION_LOST",
    "ER_ACCESS_DENIED_ERROR",
    "PROTOCOL_SEQUENCE_TIMEOUT",
  ];

  if (serverErrorCodes.includes(error.code)) {
    return res.status(500).json({
      success: false,
      message: "A database error occurred. Please try again later.",
    });
  }

  // SQL execution errors
  return res.status(400).json({
    success: false,
    message: "Unable to check your answer. Please review your SQL query.",
  });
}
});

export default router;
