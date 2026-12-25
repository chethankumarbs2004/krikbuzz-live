
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const {
  broadcastBall,
  broadcastCommentary,
} = require("../socket");

const generateCommentary = require("./aiCommentary");

const RUN_OPTIONS = [0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6];

let simulatorStarted = false;

// Generate AI commentary once every 6 deliveries.
const AI_COMMENTARY_INTERVAL = 6;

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
    commentary: "",
  });

  // Broadcast every delivery immediately.
  broadcastBall(newBall);

  console.log(
    `Demo delivery: innings ${innings}, ${over}.${ballNumber}, ${runs} runs`
  );

  // Generate AI commentary only once every 6 deliveries.
  if (newBall.seq % AI_COMMENTARY_INTERVAL === 0) {
    generateCommentary(newBall)
      .then(async (commentary) => {
        const updatedBall = await Ball.findByIdAndUpdate(
          newBall._id,
          { commentary },
          { returnDocument: "after" }
        );

        if (updatedBall) {
          broadcastCommentary(updatedBall);
        }
      })
      .catch((error) => {
        console.error("Demo AI commentary error:", error.message);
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

      // Continue generating deliveries every 2 seconds.
      setTimeout(runNextDelivery, 2000);
    };

    await runNextDelivery();
  } catch (error) {
    simulatorStarted = false;
    console.error("Unable to start demo simulator:", error.message);
  }
}

module.exports = startDemoSimulator;
