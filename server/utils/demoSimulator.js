
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const {
  broadcastBall,
  broadcastCommentary,
} = require("../socket");

const generateCommentary = require("./aiCommentary");

const RUN_OPTIONS = [0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6];

let simulatorStarted = false;
let aiCommentaryDisabledUntil = 0;

// Try Gemini once every 6 deliveries.
const AI_COMMENTARY_INTERVAL = 6;

// Generate immediate commentary using actual delivery data.
function generateFallbackCommentary(ball) {
  const runs = Number(ball.runs) || 0;
  const extras = Number(ball.extras) || 0;
  const wickets = Number(ball.wickets) || 0;

  if (wickets > 0) {
    return `OUT! A wicket falls. ${ball.batter} is dismissed. The batting side loses a wicket.`;
  }

  if (extras > 0) {
    return `${extras} extra run${extras > 1 ? "s" : ""} conceded. The delivery adds to the team's total.`;
  }

  if (runs === 0) {
    return `${ball.batter} plays a dot ball. No runs added to the scoreboard.`;
  }

  if (runs === 4) {
    return `FOUR! ${ball.batter} finds the boundary. Four runs added to the total.`;
  }

  if (runs === 6) {
    return `SIX! ${ball.batter} sends the ball over the boundary. Maximum runs!`;
  }

  return `${ball.batter} scores ${runs} run${runs > 1 ? "s" : ""}. The batting side keeps moving forward.`;
}

async function createDemoMatch() {
  let match = await Match.findOne({ slug: "demo" });

  if (!match) {
    match = await Match.create({
      slug: "demo",
      teamA: "India",
      teamB: "Australia",
      venue: "Demo Cricket Stadium",
      status: "live",
      currentInnings: 1,
      totalOvers: 20,
    });

    console.log("Demo match created:", match._id);
  }

  return match;
}

async function simulateDemoDelivery() {
  const match = await Match.findOne({ slug: "demo" });

  if (!match || match.status !== "live") {
    return;
  }

  const innings = match.currentInnings;

  const legalBallCount = await Ball.countDocuments({
    matchId: match._id,
    innings,
    isLegal: true,
  });

  // Start another innings after 20 completed overs.
  if (legalBallCount >= match.totalOvers * 6) {
    match.currentInnings += 1;
    await match.save();

    console.log("Demo match started innings:", match.currentInnings);
    return;
  }

  const over = Math.floor(legalBallCount / 6);
  const ballNumber = (legalBallCount % 6) + 1;

  const runs =
    RUN_OPTIONS[Math.floor(Math.random() * RUN_OPTIONS.length)];

  const wickets = Math.random() < 0.04 ? 1 : 0;

  const updatedMatch = await Match.findOneAndUpdate(
    { _id: match._id },
    { $inc: { lastSeq: 1 } },
    { returnDocument: "after" }
  );

  const newBall = await Ball.create({
    matchId: match._id,
    innings,
    seq: updatedMatch.lastSeq,
    over,
    ball: ballNumber,
    batter: innings % 2 === 1 ? "Demo Batter A" : "Demo Batter B",
    bowler: innings % 2 === 1 ? "Demo Bowler B" : "Demo Bowler A",
    runs,
    extras: 0,
    wickets,
    isLegal: true,

    // Every delivery immediately receives commentary.
    commentary: "",
  });

  // Generate rule-based commentary immediately.
  const fallbackCommentary = generateFallbackCommentary(newBall);

  newBall.commentary = fallbackCommentary;
  await newBall.save();

  // Broadcast the delivery with commentary.
  broadcastBall(newBall);

  console.log(
    `Demo delivery: innings ${innings}, ${over}.${ballNumber}, ${runs} runs`
  );

  // Do not call Gemini while its quota cooldown is active.
  if (Date.now() < aiCommentaryDisabledUntil) {
    return;
  }

  // Generate AI commentary once every 6 deliveries.
  if (newBall.seq % AI_COMMENTARY_INTERVAL === 0) {
    generateCommentary(newBall)
      .then(async (commentary) => {
        if (!commentary || !commentary.trim()) {
          return;
        }

        const updatedBall = await Ball.findByIdAndUpdate(
          newBall._id,
          { commentary },
          { returnDocument: "after" }
        );

        if (updatedBall) {
          broadcastCommentary(updatedBall);
          console.log("AI commentary updated for delivery:", newBall.seq);
        }
      })
      .catch((error) => {
        const message = error.message || "Unknown Gemini error";

        console.error("Demo AI commentary error:", message);

        // Pause Gemini requests after quota or API errors.
        if (/429|RESOURCE_EXHAUSTED|quota/i.test(message)) {
          aiCommentaryDisabledUntil = Date.now() + 12 * 60 * 60 * 1000;
          console.log("Gemini quota cooldown activated for 12 hours.");
        } else {
          aiCommentaryDisabledUntil = Date.now() + 5 * 60 * 1000;
          console.log("Gemini commentary cooldown activated for 5 minutes.");
        }
      });
  }
}

async function startDemoSimulator() {
  if (simulatorStarted) {
    return;
  }

  simulatorStarted = true;

  try {
    await createDemoMatch();

    console.log("Automatic demo simulator started.");

    const runNextDelivery = async () => {
      try {
        await simulateDemoDelivery();
      } catch (error) {
        console.error("Demo simulator error:", error.message);
      }

      setTimeout(runNextDelivery, 2000);
    };

    await runNextDelivery();
  } catch (error) {
    simulatorStarted = false;
    console.error("Unable to start demo simulator:", error.message);
  }
}

module.exports = startDemoSimulator;
