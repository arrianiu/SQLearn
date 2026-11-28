import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

// Check if the API key exists
if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing from the backend .env file.");
}

// Initialize Gemini
const gemini = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Model configuration
export const GEMINI_MODEL = "gemini-3.1-flash-lite";
export default gemini;