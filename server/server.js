
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const express = require("express");
const cors = require("cors");
const http = require("http");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const matchRoutes = require("./routes/matchRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const chatRoutes = require("./routes/chatRoutes");

const { initializeWebSocket } = require("./socket");
const startDemoSimulator = require("./utils/demoSimulator");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);

// Create HTTP server
const httpServer = http.createServer(app);

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    await connectDB();

    // Initialize WebSocket
    initializeWebSocket(httpServer);

    // Start HTTP and WebSocket server
    httpServer.listen(PORT, () => {
      console.log(`Krikbuzz server running on port ${PORT}`);
      console.log(`WebSocket available at ws://localhost:${PORT}/ws`);

      // Start automatic demo match simulator
      startDemoSimulator();
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
