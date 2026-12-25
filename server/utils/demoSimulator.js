
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const {
  broadcastBall,
  broadcastCommentary,
} = require("../socket");

const generateCommentary = require("./aiCommentary");

const RUN_OPTIONS = [0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6];

const INDIA_PLAYERS = [
  "Abhishek Sharma",
  "Vaibhav Sooryavanshi",
  "Tilak Varma",
  "Shreyas Iyer",
  "Axar Patel",
  "Shahbaz Ahmed",
  "Naman Dhir",
  "Shivam Dube",
  "Ishan Kishan",
  "Prabhsimran Singh",
  "Varun Chakaravarthy",
  "Arshdeep Singh",
  "Prince Yadav",
  "Mohammed Siraj",
  "Gurnoor Brar",
];

const AUSTRALIA_PLAYERS = [
  "Mitchell Marsh",
  "Xavier Bartlett",
  "Mahli Beardman",
  "Nikhil Chaudhary",
  "Tim David",
  "Joel Davies",
  "Jack Edwards",
  "Nathan Ellis",
  "Jake Fraser-McGurk",
  "Sam Harper",
  "Spencer Johnson",
  "Mitch Owen",
  "Lachlan Shaw",
  "Adam Zampa",
];

const INDIA_BOWLERS = [
  "Arshdeep Singh",
  "Varun Chakaravarthy",
  "Axar Patel",
  "Mohammed Siraj",
  "Shivam Dube",
];

const AUSTRALIA_BOWLERS = [
  "Xavier Bartlett",
  "Nathan Ellis",
  "Adam Zampa",
  "Spencer Johnson",
  "Mitchell Marsh",
];

let simulatorStarted = false;
let aiCommentaryDisabledUntil = 0;

const AI_COMMENTARY_INTERVAL = 6;

function generateFallbackCommentary(ball) {
  const runs = Number(ball.runs) || 0;
  const extras = Number(ball.extras) || 0;
  const wickets = Number(ball.wickets) || 0;

  if (wickets > 0) {
    return `OUT! ${ball.batter} is dismissed. A crucial breakthrough for the bowling side!`;
  }

  if (extras > 0) {
    return `${extras} extra run${extras > 1 ? "s" : ""} conceded. The batting side adds to its total.`;
  }

  if (runs === 0) {
    return `${ball.batter} defends the delivery. A dot ball, no runs added.`;
  }

  if (runs === 4) {
    return `FOUR! ${ball.batter} finds the boundary. Excellent batting!`;
  }

  if (runs === 6) {
    return `SIX! ${ball.batter} sends it over the boundary. Maximum!`;
  }

  return `${ball.batter} picks up ${runs} run${runs > 1 ? "s" : ""}.`;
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

  if (legalBallCount >= match.totalOvers * 6) {
    match.currentInnings += 1;
    await match.save();

    console.log("Demo match started innings:", match.currentInnings);
    return;
  }

  const over = Math.floor(legalBallCount / 6);
  const ballNumber = (legalBallCount % 6) + 1;

  const isIndiaBatting = innings % 2 === 1;

  const battingTeam = isIndiaBatting
    ? INDIA_PLAYERS
    : AUSTRALIA_PLAYERS;

  const bowlingTeam = isIndiaBatting
    ? AUSTRALIA_BOWLERS
    : INDIA_BOWLERS;

  // Count wickets to determine the next batter.
  const wicketsSoFar = await Ball.countDocuments({
    matchId: match._id,
    innings,
    wickets: { $gt: 0 },
  });

  const batterIndex = Math.min(
    wicketsSoFar,
    battingTeam.length - 1
  );

  // Rotate bowlers after every over.
  const bowlerIndex = over % bowlingTeam.length;

  const batter = battingTeam[batterIndex];
  const bowler = bowlingTeam[bowlerIndex];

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
    batter,
    bowler,
    runs,
    extras: 0,
    wickets,
    isLegal: true,
    commentary: "",
  });

  // Generate immediate fallback commentary.
  newBall.commentary = generateFallbackCommentary(newBall);
  await newBall.save();

  // Broadcast delivery with commentary.
  broadcastBall(newBall);

  console.log(
    `Demo delivery: innings ${innings}, ${over}.${ballNumber}, ${batter} vs ${bowler}, ${runs} runs`
  );

  if (Date.now() < aiCommentaryDisabledUntil) {
    return;
  }

  // Try Gemini once every six deliveries.
  if (newBall.seq % AI_COMMENTARY_INTERVAL === 0) {
    generateCommentary(newBall)
      .then(async (commentary) => {
        if (
          typeof commentary !== "string" ||
          !commentary.trim()
        ) {
          return;
        }

        const updatedBall = await Ball.findByIdAndUpdate(
          newBall._id,
          { commentary },
          { returnDocument: "after" }
        );

        if (updatedBall) {
          broadcastCommentary(updatedBall);
          console.log(
            "AI commentary updated for delivery:",
            newBall.seq
          );
        }
      })
      .catch((error) => {
        const message = error.message || "Unknown Gemini error";

        console.error("Demo AI commentary error:", message);

        if (/429|RESOURCE_EXHAUSTED|quota/i.test(message)) {
          aiCommentaryDisabledUntil =
            Date.now() + 12 * 60 * 60 * 1000;

          console.log("Gemini quota cooldown activated for 12 hours.");
        } else {
          aiCommentaryDisabledUntil =
            Date.now() + 5 * 60 * 1000;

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

    console.error(
      "Unable to start demo simulator:",
      error.message
    );
  }
}

module.exports = startDemoSimulator;
