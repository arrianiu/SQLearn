
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import pool from "./config/db.js";
import practicePool from "./config/practiceDb.js";

import queryRoutes from "./routes/queryRoutes.js";
import explainRoutes from "./routes/explainRoutes.js";
import tutorRoutes from "./routes/tutorRoutes.js";
import lessonRoutes from "./routes/lessonRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import exerciseRoutes from "./routes/exerciseRoutes.js";
import quizRoutes from "./routes/quizRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

import authMiddleware from "./middleware/authMiddleware.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// CORS configuration
const allowedOrigins = (
  process.env.FRONTEND_URLS || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
  })
);

// Request body size limit
app.use(express.json({ limit: "100kb" }));

// API routes
app.use("/api/query", queryRoutes);
app.use("/api/query/explain", explainRoutes);
app.use("/api/tutor", tutorRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/exercises", exerciseRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Test route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to SQLearn Backend API!",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "SQLearn backend is running",
  });
});

// Main database connection test
app.get("/api/db-test", authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS connection_test");

    res.json({
      status: "success",
      message: "Successfully connected to TiDB Cloud!",
      result: rows[0],
    });
  } catch (error) {
    console.error("Database connection error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

// Practice database connection test
app.get("/api/practice-db-test", authMiddleware, async (req, res) => {
  try {
    const [rows] = await practicePool.query(
      "SELECT COUNT(*) AS total_students FROM students"
    );

    res.json({
      status: "success",
      message: "Practice database connected successfully!",
      total_students: rows[0].total_students,
    });
  } catch (error) {
    console.error("Practice DB error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Practice database connection failed.",
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`SQLearn backend running on port ${PORT}`);
});
