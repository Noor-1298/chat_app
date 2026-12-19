
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

const app = express();

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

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

// Models users can select
const AVAILABLE_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite"
];

const SYSTEM_PROMPT = `
You are a helpful, intelligent, and friendly AI assistant.
Answer questions accurately and clearly.
Explain difficult concepts in simple language.
Use examples and step-by-step explanations when useful.
If you are unsure about something, say so instead of making up information.
Format your answers using Markdown when appropriate.
`;

app.get("/", async (req, res) => {
  try {
    const chats = await Chat.find().sort({ createdAt: 1 });
    res.render("home", { chats });
  } catch (error) {
    console.error("Error loading chats:", error);
    res.status(500).send("Could not load conversations.");
  }
});

app.post("/new", async (req, res) => {
  try {
    const prompt = req.body.prompt?.trim();
    const selectedModel = req.body.model;

    if (!prompt) {
      return res.redirect("/");
    }

    // Validate model selection on the server
    const model = AVAILABLE_MODELS.includes(selectedModel)
      ? selectedModel
      : AVAILABLE_MODELS[0];

    // Retrieve previous conversations from MongoDB
    const previousChats = await Chat.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Convert database records into AI conversation messages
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

    // Generate AI response using system prompt and conversation history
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

    // Save current conversation in MongoDB
    await Chat.create({
      user_prompt: prompt,
      ai_response: text
    });

    res.redirect("/");
  } catch (error) {
  console.error("Error generating response:", error);

  if (error.statusCode === 429) {
    return res.status(429).send(
      "Gemini API limit reached. Please wait one minute and try again."
    );
  }

  res.status(500).send("Something went wrong. Please try again.");
}
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB.");
    app.listen(process.env.PORT || 3000, () => {
      console.log(`Server running at http://localhost:${process.env.PORT || 3000}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
  });
