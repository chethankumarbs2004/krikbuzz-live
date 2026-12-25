
const express = require("express");
const router = express.Router();

const ChatMessage = require("../models/ChatMessage");
const findMatch = require("../utils/findMatch");

const { protect } = require("../middleware/authMiddleware");
const rateLimit = require("express-rate-limit");
const moderateMessage = require("../utils/aiModeration");
const { broadcastChatMessage } = require("../socket");

// Allow a maximum of 5 messages every 10 seconds
const chatLimiter = rateLimit({
  windowMs: 10 * 1000,
  max: 5,
  keyGenerator: (req) => req.user._id.toString(),
  message: {
    message: "Too many messages. Please wait 10 seconds.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================
// GET: Previous chat messages
// Supports ObjectId and demo
// ============================================

router.get("/:id/chat", protect, async (req, res) => {
  try {
    const match = await findMatch(req.params.id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const messages = await ChatMessage.find({
      matchId: match._id,
    })
      .populate("userId", "name")
      .sort({ createdAt: 1 })
      .limit(100);

    return res.status(200).json({
      messages,
    });
  } catch (error) {
    console.error("Fetch chat error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch chat messages",
    });
  }
});

// ============================================
// POST: Send a new chat message
// Supports ObjectId and demo
// ============================================

router.post("/:id/chat", protect, chatLimiter, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty",
      });
    }

    if (text.trim().length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters",
      });
    }

    const match = await findMatch(req.params.id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    // AI moderation check
    let moderation;

    try {
      moderation = await moderateMessage(text.trim());
    } catch (error) {
      console.error("AI moderation failed:", error.message);

      return res.status(503).json({
        message: "Chat moderation is temporarily unavailable",
      });
    }

    // Reject inappropriate messages
    if (!moderation.allowed) {
      return res.status(422).json({
        message: "Message rejected by AI moderation",
        reason: moderation.reason,
      });
    }

    // Save message in MongoDB
    const message = await ChatMessage.create({
      matchId: match._id,
      userId: req.user._id,
      text: text.trim(),
    });

    const populatedMessage = await message.populate(
      "userId",
      "name"
    );

    // Broadcast the saved message to connected fans
    broadcastChatMessage(populatedMessage);

    return res.status(201).json({
      message: "Chat message sent successfully",
      chat: populatedMessage,
    });
  } catch (error) {
    console.error("Send chat error:", error.message);

    return res.status(500).json({
      message: "Failed to send chat message",
    });
  }
});

module.exports = router;
