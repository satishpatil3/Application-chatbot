
import "dotenv/config";
import express from "express";
import cors from "cors";

import { connectDB } from "./config/db.js";
import { connectChroma } from "./config/chroma.js";

import authRoutes from "./routes/auth.routes.js";
import documentRoutes from "./routes/document.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";

const app = express();

// ===============================
// MIDDLEWARE
// ===============================

app.use(cors());

app.use(express.json());

// ===============================
// ROOT ROUTE
// ===============================

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Application Knowledge Chatbot API is running",
  });
});

// ===============================
// API ROUTES
// ===============================

// Authentication routes
app.use("/api/auth", authRoutes);

// Document management routes
app.use("/api/documents", documentRoutes);

// Chat and conversation routes
app.use("/api/chat", chatRoutes);
app.use("/api/conversations", conversationRoutes);

// ===============================
// 404 ROUTE
// ===============================

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ===============================
// SERVER CONFIGURATION
// ===============================

const PORT = Number(process.env.PORT) || 8080;

// ===============================
// START SERVER
// ===============================

const startServer = async () => {
  try {
    // Connect MongoDB first
    await connectDB();
    console.log("MongoDB connected successfully!");

    // Connect ChromaDB
    await connectChroma();
    console.log("ChromaDB connected successfully!");

    // Start Express server after both connections
    app.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log("Application Knowledge Chatbot API");
      console.log("-----------------------------------");
      console.log(`Server running at http://localhost:${PORT}`);
      console.log("MongoDB: Connected");
      console.log("ChromaDB: Connected");
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
