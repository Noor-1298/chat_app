
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

const app = express();

// App configuration
app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

// Chat database schema
const chatSchema = new mongoose.Schema(
  {
    user_prompt: {
      type: String,
      required: true,
      trim: true
    },
    ai_response: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

const Chat = mongoose.model("chat", chatSchema);

// Available Gemini models
const AVAILABLE_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite"
];

// System prompt
const SYSTEM_PROMPT = `
You are a helpful, intelligent, and friendly AI assistant.
Answer questions accurately and clearly.
Explain difficult concepts in simple language.
Use examples and step-by-step explanations when useful.
If you are unsure about something, say so instead of making up information.
Format your answers using Markdown when appropriate.
Avoid unnecessary repetition.
`;

// MongoDB connection
let dbConnection;

async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI environment variable is missing.");
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!dbConnection) {
    dbConnection = mongoose.connect(process.env.MONGO_URI);
  }

  try {
    await dbConnection;
  } catch (error) {
    dbConnection = null;
    throw error;
  }
}

// Connect to MongoDB before processing requests
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("MongoDB connection error:", error);
    res.status(500).send("Database connection failed.");
  }
});

// Home page
app.get("/", async (req, res) => {
  try {
    const chats = await Chat.find().sort({ createdAt: 1 });
    res.render("home", { chats });
  } catch (error) {
    console.error("Error loading chats:", error);
    res.status(500).send("Could not load conversations.");
  }
});

// Generate a new AI response
app.post("/new", async (req, res) => {
  try {
    const prompt = req.body.prompt?.trim();
    const selectedModel = req.body.model;

    if (!prompt) {
      return res.redirect("/");
    }

    // Validate selected model
    const model = AVAILABLE_MODELS.includes(selectedModel)
      ? selectedModel
      : AVAILABLE_MODELS[0];

    // Retrieve previous conversations
    const previousChats = await Chat.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Convert history into Gemini message format
    const conversationHistory = previousChats
      .reverse()
      .flatMap((chat) => [
        {
          role: "user",
          content: chat.user_prompt
        },
        {
          role: "assistant",
          content: chat.ai_response || ""
        }
      ]);

    // Generate AI response
    const { text } = await generateText({
      model: google(model),
      system: SYSTEM_PROMPT,
      messages: [
        ...conversationHistory,
        {
          role: "user",
          content: prompt
        }
      ]
    });

    // Save conversation in MongoDB
    await Chat.create({
      user_prompt: prompt,
      ai_response: text
    });

    res.redirect("/");
  } catch (error) {
    console.error("Error generating response:", error);

    if (error.statusCode === 429) {
      return res.status(429).send(
        "Gemini API limit reached. Please wait and try again."
      );
    }

    res.status(500).send("Something went wrong. Please try again.");
  }
});

// Local development server
if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 3000, () => {
    console.log(
      `Server running at http://localhost:${process.env.PORT || 3000}`
    );
  });
}

// Export Express app for Vercel
export default app;
