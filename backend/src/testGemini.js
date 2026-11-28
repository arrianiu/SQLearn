
import gemini, { GEMINI_MODEL } from "./config/gemini.js";

async function testGemini() {
  try {
    console.log("Connecting to Gemini...");
    console.log("Using model:", GEMINI_MODEL);

    const response = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents:
        "Explain what SQL SELECT does in one beginner-friendly sentence.",
    });

    console.log("\nGemini response:");
    console.log(response.text);

    console.log("\nGemini connection successful!");

  } catch (error) {
    console.error("\nGemini connection failed:");
    console.error("Error message:", error.message);
    console.error("Error cause:", error.cause);
    console.error("Full error:", error);
  }
}

testGemini();
