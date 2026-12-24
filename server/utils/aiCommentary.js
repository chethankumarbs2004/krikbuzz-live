
const { GoogleGenAI } = require("@google/genai");

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing");
}

const ai = new GoogleGenAI({
  apiKey,
  vertexai: false,
});

async function generateCommentary(ball) {
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: `
You are a cricket ball-by-ball commentator.

Generate one short, exciting commentary sentence
using ONLY the following stored delivery data.

Do not invent player actions, field positions,
match situations, or events.

Delivery data:
Batter: ${ball.batter}
Bowler: ${ball.bowler}
Runs: ${ball.runs}
Extras: ${ball.extras}
Wickets: ${ball.wickets}
Over: ${ball.over}
Ball: ${ball.ball}

Return only the commentary sentence.
`,
    config: {
      temperature: 0.4,
    },
  });

  return response.text.trim();
}

module.exports = generateCommentary;
