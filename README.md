# AI Chat Application

An AI-powered chat application built with Node.js, Express, MongoDB, and Google's Gemini models.

## Features

- AI-powered conversations using Gemini.
- Custom system prompt for AI responses.
- Conversation history stored in MongoDB.
- Previous messages sent to Gemini for conversation memory.
- Gemini model selection through a dropdown.
- Markdown rendering for AI responses.

## Tech Stack

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- EJS
- Google Gemini API
- Vercel AI SDK

## Environment Variables

Create a `.env` file in the project root:

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key
MONGO_URI=your_mongodb_connection_string
PORT=3000
```

Never upload your actual `.env` file or API keys to GitHub.

## Run Locally

1. Clone the repository.
2. Install dependencies:

   `npm install`

3. Configure your `.env` file.
4. Start the application:

   `npm run dev`

5. Open `http://localhost:3000` in your browser.

## Live Deployment

View Live AI Chat Application: https://chatapp-ochre-one.vercel.app