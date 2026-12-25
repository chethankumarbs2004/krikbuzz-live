const express = require("express");

const { broadcastBall, broadcastCommentary } = require("../socket");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

const calculateScore = require("../utils/scoreCalculator");
const generateCommentary = require("../utils/aiCommentary");
const askMatchAssistant = require("../utils/aiMatchAssistant");

const router = express.Router();

// ============================================
// ADMIN ONLY: Create a match
// ============================================

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { teamA, teamB, venue, totalOvers } = req.body;

    if (
      typeof teamA !== "string" ||
      !teamA.trim() ||
      typeof teamB !== "string" ||
      !teamB.trim() ||
      teamA.trim().toLowerCase() === teamB.trim().toLowerCase()
    ) {
      return res.status(400).json({
        message: "Please provide two different team names",
      });
    }

    const overs = totalOvers === undefined ? 20 : totalOvers;

    if (!Number.isInteger(overs) || overs < 1 || overs > 50) {
      return res.status(400).json({
        message: "Total overs must be between 1 and 50",
      });
    }

    const match = await Match.create({
      teamA: teamA.trim(),
      teamB: teamB.trim(),
      venue: venue || "Unknown",
      totalOvers: overs,
      status: "live",
      currentInnings: 1,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: "Match created successfully",
      match,
    });
  } catch (error) {
    console.error("Create match error:", error.message);

    return res.status(500).json({
      message: "Unable to create match",
    });
  }
});

// ============================================
// GET: All matches
// ============================================

router.get("/", async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    return res.status(200).json({
      matches,
    });
  } catch (error) {
    console.error("Get matches error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch matches",
    });
  }
});

// ============================================
// GET: Deliveries after a sequence number
// ============================================

router.get("/:id/balls", async (req, res) => {
  try {
    const { id } = req.params;
    const since = Number(req.query.since || 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        message: "Invalid sequence number",
      });
    }

    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .lean();

    return res.status(200).json({
      balls,
    });
  } catch (error) {
    console.error("Get balls error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch deliveries",
    });
  }
});

// ============================================
// GET: Current score
// ============================================

router.get("/:id/score", async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await Ball.find({
      matchId: match._id,
      innings: match.currentInnings,
    }).lean();

    const score = calculateScore(balls);

    return res.status(200).json({
      match,
      score,
    });
  } catch (error) {
    console.error("Get score error:", error.message);

    return res.status(500).json({
      message: "Unable to calculate score",
    });
  }
});

// ============================================
// AI: Ask Match Assistant
// ============================================

router.post("/:id/ask", protect, async (req, res) => {
  try {
    const { question } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 500
    ) {
      return res.status(400).json({
        message: "Question must be between 1 and 500 characters",
      });
    }

    const match = await Match.findById(req.params.id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await Ball.find({
      matchId: match._id,
    })
      .sort({ seq: 1 })
      .lean();

    const currentInningsBalls = balls.filter(
      (ball) => ball.innings === match.currentInnings
    );

    const score = calculateScore(currentInningsBalls);

    const matchData = {
      teamA: match.teamA,
      teamB: match.teamB,
      venue: match.venue,
      status: match.status,
      currentInnings: match.currentInnings,
      totalOvers: match.totalOvers,
      score,
      deliveries: currentInningsBalls.map((ball) => ({
        seq: ball.seq,
        over: ball.over,
        ball: ball.ball,
        batter: ball.batter,
        bowler: ball.bowler,
        runs: ball.runs,
        extras: ball.extras,
        wickets: ball.wickets,
        commentary: ball.commentary,
      })),
    };

    const answer = await askMatchAssistant(
      question.trim(),
      matchData
    );

    return res.status(200).json({
      answer,
    });
  } catch (error) {
    console.error("Ask Match error:", error.message);

    return res.status(503).json({
      message: "AI Match Assistant is temporarily unavailable",
    });
  }
});

// ============================================
// ADMIN ONLY: Simulate a cricket delivery
// ============================================

router.post("/:id/simulate", protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;

    const {
      innings = 1,
      batter = "Batter",
      bowler = "Bowler",
      runs = 0,
      extras = 0,
      wickets = 0,
      isLegal = true,
      commentary = "",
    } = req.body;

    // Validate delivery information
    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(runs) ||
      runs < 0 ||
      !Number.isInteger(extras) ||
      extras < 0 ||
      !Number.isInteger(wickets) ||
      wickets < 0 ||
      wickets > 10 ||
      typeof isLegal !== "boolean" ||
      typeof batter !== "string" ||
      typeof bowler !== "string" ||
      typeof commentary !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid delivery information",
      });
    }

    // Find match
    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    if (match.status !== "live") {
      return res.status(400).json({
        message: "Cannot simulate deliveries for a non-live match",
      });
    }

    if (innings !== match.currentInnings) {
      return res.status(400).json({
        message: "Delivery innings does not match current innings",
      });
    }

    // Count legal deliveries in the current innings
    const legalBallCount = await Ball.countDocuments({
      matchId: id,
      innings,
      isLegal: true,
    });

    // Check innings over limit
    if (legalBallCount >= match.totalOvers * 6) {
      return res.status(400).json({
        message: "This innings has reached its over limit",
      });
    }

    // Calculate correct over and ball number
    // Database over numbering starts from 0
    const over = Math.floor(legalBallCount / 6);
    const ball = (legalBallCount % 6) + 1;

    // Generate next unique sequence number
    const updatedMatch = await Match.findOneAndUpdate(
      { _id: id },
      { $inc: { lastSeq: 1 } },
      { new: true }
    );

    if (!updatedMatch) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    // Save delivery
    const newBall = await Ball.create({
      matchId: id,
      innings,
      seq: updatedMatch.lastSeq,
      over,
      ball,
      batter: batter.trim() || "Batter",
      bowler: bowler.trim() || "Bowler",
      runs,
      extras,
      wickets,
      isLegal,
      commentary: commentary.trim(),
    });

    // Broadcast delivery to connected fans
    broadcastBall(newBall);

    // Generate AI commentary in the background
    if (!commentary.trim()) {
      (async () => {
        try {
          const generatedText = await generateCommentary(newBall);

          const updatedBall = await Ball.findByIdAndUpdate(
            newBall._id,
            {
              commentary: generatedText,
            },
            {
              new: true,
            }
          );

          if (updatedBall) {
            broadcastCommentary(updatedBall);

            console.log(
              "AI commentary generated for ball:",
              updatedBall.seq
            );
          }
        } catch (error) {
          console.error(
            "AI commentary generation failed:",
            error.message
          );
        }
      })();
    }

    return res.status(201).json({
      message: "Delivery simulated successfully",
      ball: newBall,
    });
  } catch (error) {
    console.error("Simulation error:", error.message);

    return res.status(500).json({
      message: "Unable to simulate delivery",
    });
  }
});

module.exports = router;