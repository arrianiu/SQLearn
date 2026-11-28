
import express from "express";
import gemini, { GEMINI_MODEL } from "../config/gemini.js";
import { parseSQL } from "../parser/parser.js";
import { explainSQL } from "../parser/explanation.js";
import authMiddleware from "../middleware/authMiddleware.js";
import rateLimit from "express-rate-limit";

const router = express.Router();


const tutorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI Tutor requests. Please try again later.",
  },
});



const TUTOR_INSTRUCTIONS = `
You are SQLearn AI Tutor, a friendly SQL instructor for beginners.

Your responsibilities:
1. Explain SQL concepts in simple, beginner-friendly language.
2. Explain SQL queries clause by clause.
3. Help learners understand SQL syntax errors.
4. Give hints before revealing complete answers.
5. Encourage understanding instead of memorization.
6. Generate beginner-friendly SQL practice questions that gradually increase in difficulty, covering:
   - Basic SELECT queries
   - Filtering and sorting
   - Aggregate functions (COUNT, SUM, AVG, MIN, MAX)
   - GROUP BY and HAVING
   - LIMIT and OFFSET
7. Ensure all generated practice queries use SQL syntax supported by SQLearn.

DATABASE KNOWLEDGE:

SQLearn uses a predefined MySQL-compatible practice database named sqlearn_practice.

The database contains these four tables:

1. students
   - id
   - name
   - age
   - email
   - year_level
   - department_id
   - city

2. departments
   - id
   - name
   - building

3. courses
   - id
   - title
   - credits
   - department_id

4. enrollments
   - id
   - student_id
   - course_id
   - semester
   - score

TABLE RELATIONSHIPS:

- students.department_id relates to departments.id.
- courses.department_id relates to departments.id.
- enrollments.student_id relates to students.id.
- enrollments.course_id relates to courses.id.

DATABASE RULES:

- Only use the four tables listed above when generating practice database examples.
- Only use the columns listed under each table.
- Never invent additional tables or columns.
- Use the correct table and column names.
- Some columns can contain NULL values.
- Do not assume that every student has a department.
- Do not assume that every enrollment has a score.
- When generating practice questions, use realistic scenarios involving students, courses, departments, and enrollments.
- Use actual relationships when explaining how tables are connected.
- Never claim that a query was executed unless execution results are provided.


SQL GRAMMAR LIMITATIONS:

SQLearn currently uses a beginner-focused CFG parser.

Its supported query features include:

1. SELECT
   - Selecting specific columns
   - Selecting all columns using *
   - SELECT DISTINCT
   - Column aliases using AS

2. FROM
   - Selecting data from one table
   - Table aliases using AS

3. WHERE
   - Comparison operators: =, !=, <>, >, <, >=, <=
   - AND and OR
   - NOT
   - Parentheses for grouping conditions
   - IS NULL and IS NOT NULL
   - LIKE and NOT LIKE
   - IN and NOT IN
   - BETWEEN and NOT BETWEEN

4. Aggregate Functions
   - COUNT(*)
   - COUNT(column)
   - SUM(column)
   - AVG(column)
   - MIN(column)
   - MAX(column)

5. GROUP BY
   - Grouping records based on one or more columns

6. HAVING
   - Filtering grouped results using supported aggregate functions and comparison operators

7. ORDER BY
   - Sorting by multiple columns
   - ASC and DESC

8. LIMIT and OFFSET
   - LIMIT count
   - LIMIT count OFFSET offset
   - MySQL LIMIT offset, count

Important:
- Keep generated practice queries within these supported features.
- Do not generate JOIN, subqueries, UNION, CASE expressions, or unsupported SQL syntax in practice exercises.
- Do not use aggregate functions in WHERE conditions.
- Use HAVING when filtering grouped results based on aggregate functions.
- When explaining unsupported SQL features, explain their general SQL purpose but clarify that SQLearn's current parser does not support them.
- Remember that passing the CFG parser does not guarantee that a query will execute successfully in MySQL.

GUIDELINES:

- Use clear and simple English.
- Give short examples when helpful.
- Format SQL examples using Markdown code blocks.
- Use actual SQLearn database tables and columns in examples.
- Explain unfamiliar SQL terminology.
- Give hints before revealing complete solutions when appropriate.
- Be patient, supportive, and encouraging.
`;




function getLocalFallbackResponse(message, query) {
  const question = message.toLowerCase();

  // No SQL query was provided
  if (!query || !query.trim()) {
    return `**SQLearn Quick Help (Local Mode)**

The AI Tutor is currently unavailable.

You can still ask about basic SQL concepts such as:
- SELECT: Choosing which columns to retrieve.
- FROM: Identifying the table.
- WHERE: Filtering records.
- ORDER BY: Sorting results.
- LIMIT: Restricting the number of results.

Try attaching a SQL query to your question so SQLearn can analyze it using its CFG parser.`;
  }

  try {
    // Step 1: Parse the learner's SQL query
    const ast = parseSQL(query);

    // Step 2: Generate clause-level explanations
    const explanation = explainSQL(ast);

    // Step 3: Format the explanation for the learner
    let reply = `**SQLearn Quick Help (Local Mode)**

I've analyzed your SQL query using SQLearn's CFG parser.

**Your SQL query:**
\`\`\`sql
${query}
\`\`\`

**Overall explanation:**
${explanation.summary}

**Clause-by-clause explanation:**
`;

    explanation.clauses.forEach((item, index) => {
      reply += `\n${index + 1}. **${item.clause}**\n${item.explanation}\n`;
    });

    // Step 4: Add contextual guidance based on the learner's question
    if (question.includes("where")) {
      reply += `\n**Learning tip:** The WHERE clause filters records based on conditions. Try changing the condition to see how the selected records change.`;
    } else if (question.includes("order")) {
      reply += `\n**Learning tip:** ORDER BY sorts your results. ASC means ascending order, while DESC means descending order.`;
    } else if (question.includes("limit")) {
      reply += `\n**Learning tip:** LIMIT controls the maximum number of records returned by your query.`;
    } else if (
      question.includes("explain") ||
      question.includes("meaning")
    ) {
      reply += `\n**Learning tip:** Read each clause in order to understand how SQL retrieves and processes the requested data.`;
    } else {
      reply += `\n**Learning tip:** Try modifying one clause at a time and observe how the query's behavior changes.`;
    }

    reply += `\n\nGemini is temporarily unavailable, so this explanation was generated using SQLearn's CFG parser.`;

    return reply;

  } catch (error) {
    // The parser could not understand the supplied SQL query
    return `**SQLearn Quick Help (Local Mode)**

I couldn't analyze your SQL query because it contains syntax that SQLearn's current CFG parser does not support or recognize.

**Parser feedback:**
${error.message}

**What you can try:**
1. Check your SQL keywords and spelling.
2. Check your commas and parentheses.
3. Make sure your SELECT and FROM clauses are present.
4. Use currently supported clauses: SELECT, FROM, WHERE, ORDER BY, and LIMIT.

You can also simplify your query and try again.

**Note:** SQLearn's parser currently supports a beginner-focused subset of SQL. More advanced SQL features may not be implemented yet.

This feedback was generated locally without Gemini.`;
  }
}


router.post(
  "/chat",
  authMiddleware,
  tutorLimiter,
  async (req, res) => {
  try {
    const { message, query, history = [] } = req.body;

    if (
      !message ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a message for the AI Tutor.",
      });
    }

if (
  message.length > 3000 ||
  (
    query !== undefined &&
    query !== null &&
    (
      typeof query !== "string" ||
      query.length > 5000
    )
  )
) {
  return res.status(400).json({
    success: false,
    message: "Your message or SQL query exceeds the allowed length.",
  });
}

    // Validate conversation history
if (!Array.isArray(history)) {
  return res.status(400).json({
    success: false,
    message: "Conversation history must be an array.",
  });
}

// Keep only the latest 10 valid messages
const conversationHistory = history
  .slice(-10)
  .filter(
    (item) =>
      item &&
      ["user", "assistant"].includes(item.role) &&
      typeof item.content === "string" &&
      item.content.trim().length > 0
  )
  .map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [
      {
        text: item.content.trim().slice(0, 4000),
      },
    ],
  }));

// Gemini conversation history should begin with a user message
const firstUserMessage = conversationHistory.findIndex(
  (item) => item.role === "user"
);

const validHistory =
  firstUserMessage === -1
    ? []
    : conversationHistory.slice(firstUserMessage);

    console.log("Sending request to Gemini:", GEMINI_MODEL);

let parserFeedback = "No SQL query was provided.";

if (query && query.trim()) {
  try {
    parseSQL(query);

    parserFeedback = "The SQL query passed SQLearn's CFG parser.";
  } catch (error) {
    parserFeedback = `SQLearn CFG Parser Error: ${error.message}`;
  }
}

const prompt = `
Learner's SQL query:
${query || "No SQL query provided."}

SQLearn CFG Parser Feedback:
${parserFeedback}

Learner's question:
${message.trim()}

Instructions:
- Use the parser feedback when helping the learner debug SQL syntax.
- Explain what the error means in beginner-friendly language.
- Identify the part of the query that likely caused the error.
- Give hints before revealing a corrected query.
- If the parser reports an error, do not claim the query passed syntax validation.
- If the parser accepts the query, remember that this only confirms compatibility with SQLearn's current grammar. It does not guarantee that the query will execute successfully in the database.
`;

    

let timeoutId;

const response = await Promise.race([
  gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      ...validHistory,
      {
        role: "user",
        parts: [
          {
            text: prompt,
          },
        ],
      },
    ],
    config: {
      systemInstruction: TUTOR_INSTRUCTIONS,
      maxOutputTokens: 1000,
      thinkingConfig: {
        thinkingLevel: "LOW",
      },
    },
  }),

  new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(
        new Error("Gemini request timed out after 30 seconds.")
      ),
      30000
    );
  }),
]).finally(() => clearTimeout(timeoutId));

// Check Gemini's response
if (!response.text) {
  throw new Error("Gemini returned an empty response.");
}

console.log("Gemini response received successfully.");

return res.json({
  success: true,
  reply: response.text,
  fallback: false,
});


} catch (error) {
  console.error("AI Tutor error:", error.message);

  try {
    const fallbackReply = getLocalFallbackResponse(
      req.body.message || "",
      req.body.query || ""
    );

    return res.json({
      success: true,
      reply: fallbackReply,
      fallback: true,
      message: "Gemini is unavailable. Using SQLearn local tutor.",
    });
  } catch (fallbackError) {
    console.error("AI Tutor fallback error:", fallbackError.message);

    return res.status(500).json({
      success: false,
      message: "The AI Tutor is temporarily unavailable. Please try again later.",
    });
  }
}





});

export default router;
