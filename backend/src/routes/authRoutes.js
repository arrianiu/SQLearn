
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import rateLimit from "express-rate-limit";


const router = express.Router();


const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});


// Register a new learner
router.post("/register", async (req, res) => {
  try {
    const { username, accessCode } = req.body;

if (
  typeof username !== "string" ||
  typeof accessCode !== "string" ||
  !username.trim() ||
  !accessCode
) {
  return res.status(400).json({
    success: false,
    message: "Nickname and access code are required.",
  });
}

    const cleanUsername = username.trim();

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.status(400).json({
        success: false,
        message: "Nickname must be between 3 and 30 characters.",
      });
    }

    if (typeof accessCode !== "string" || accessCode.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Access code must contain at least 6 characters.",
      });
    }

    const [existingUsers] = await pool.execute(
      "SELECT id FROM users WHERE username = ?",
      [cleanUsername]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "This nickname is already taken.",
      });
    }

    const passwordHash = await bcrypt.hash(accessCode, 12);

    const [result] = await pool.execute(
      "INSERT INTO users (username, password_hash) VALUES (?, ?)",
      [cleanUsername, passwordHash]
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully!",
      user: {
        id: result.insertId,
        username: cleanUsername,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create your account.",
    });
  }
});

// Log in an existing learner
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { username, accessCode } = req.body;

if (
  typeof username !== "string" ||
  typeof accessCode !== "string" ||
  !username.trim() ||
  !accessCode
) {
  return res.status(400).json({
    success: false,
    message: "Nickname and access code are required.",
  });
}

    const [users] = await pool.execute(
      "SELECT id, username, password_hash FROM users WHERE username = ?",
      [username.trim()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid nickname or access code.",
      });
    }

    const user = users[0];

    const isValid = await bcrypt.compare(
      accessCode,
      user.password_hash
    );

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid nickname or access code.",
      });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        id: user.id,
        username: user.username,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to log in.",
    });
  }
});

export default router;
