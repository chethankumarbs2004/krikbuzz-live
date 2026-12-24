const { GoogleGenAI } = require("@google/genai");

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
}

const ai = new GoogleGenAI({
    apiKey,
    vertexai: false
});

async function askMatchAssistant(question, matchData) {

    const prompt = `
You are Krikbuzz Live's cricket match assistant.

Answer the user's question using ONLY the stored match data below.

Rules:
1. Never invent scores, statistics, players, or events.
2. If the information is not available, clearly say:
   "Sorry, this information is not available in the stored match data."
3. Keep answers simple and concise.
4. Do not assume missing information.

STORED MATCH DATA:
${JSON.stringify(matchData, null, 2)}

USER QUESTION:
${question}
`;

    const models = [
        "gemini-3.5-flash-lite",
        "gemini-2.5-flash-lite"
    ];

    let lastError;

    for (const model of models) {
        try {
            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    temperature: 0.2
                }
            });

            return response.text.trim();

        } catch (error) {
            lastError = error;
            console.error(
                `Ask Match failed with ${model}:`,
                error.message
            );
        }
    }

    throw lastError;
}

module.exports = askMatchAssistant;