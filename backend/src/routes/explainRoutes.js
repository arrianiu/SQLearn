import express from "express";
import { parseSQL } from "../parser/parser.js";
import { explainSQL } from "../parser/explanation.js";
import authMiddleware from "../middleware/authMiddleware.js";



const router = express.Router();

router.post("/", authMiddleware, (req, res) => {
    const { query } = req.body;

      if (
    typeof query !== "string" ||
    !query.trim() ||
    query.length > 5000
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid SQL query is required. Maximum length is 5000 characters.",
    });
  }

  try {
    const ast = parseSQL(query);
    const explanation = explainSQL(ast);

    return res.json({
      success: true,
      ast,
      explanation,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;