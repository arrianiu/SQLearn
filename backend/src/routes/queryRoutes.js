
import express from "express";
import practicePool from "../config/practiceDb.js";
import { parseSQL } from "../parser/parser.js";
import { explainSQL } from "../parser/explanation.js";
import authMiddleware from "../middleware/authMiddleware.js";


const router = express.Router();
router.use(authMiddleware);
const MAX_QUERY_LENGTH = 5000;
const MAX_RESULT_ROWS = 500;
const QUERY_TIMEOUT = 10000;

router.post("/execute", async (req, res) => {
  try {
    const { query } = req.body;

    // 1. Validate input
    if (!query || typeof query !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please provide a SQL query.",
      });
    }

    const normalizedQuery = query.trim();

    if (normalizedQuery.length > MAX_QUERY_LENGTH) {
      return res.status(400).json({
        success: false,
        message: "Query is too long. Maximum length is 5000 characters.",
      });
    }

    // 2. Parse and validate using the CFG parser
    let ast;

    try {
      ast = parseSQL(normalizedQuery);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: "SQL syntax validation failed.",
        error: error.message,
      });
    }

// 3. Ensure only SELECT queries are accepted
if (ast.type !== "SELECT") {
  return res.status(403).json({
    success: false,
    message: "Only SELECT queries are allowed.",
  });
}

// 4. Generate plain-language explanation
const explanation = explainSQL(ast);

// 5. Execute query with a maximum result limit
const cleanQuery = normalizedQuery.replace(/;$/, "");

const limitedQuery = `
  SELECT *
  FROM (${cleanQuery}) AS sqlearn_limited_results
  LIMIT ${MAX_RESULT_ROWS}
`;

const [rows, fields] = await practicePool.query({
  sql: limitedQuery,
  timeout: QUERY_TIMEOUT,
});

    // 6. Return results
return res.json({
  success: true,
  columns: fields.map((field) => field.name),
  rows,
  rowCount: rows.length,
  explanation,
});

  } catch (error) {
    console.error("Query execution error:", error.message);

    return res.status(400).json({
      success: false,
      message: "SQL query execution failed. Please check your query and try again.",
    });
  }
});

export default router;
