
require("dotenv").config();

const Groq = require("groq-sdk");
const Ball = require("../models/Ball");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
  timeout: 10000,
});

// Prevent repeated requests after Groq rate limiting.
let cooldownUntil = 0;
let cooldownLogged = false;

const DEFAULT_COOLDOWN_MS = 15 * 60 * 1000;

const isValidCommentary = (commentary) => {
  if (!commentary || typeof commentary !== "string") {
    return false;
  }

  const cleaned = commentary.trim();
  const words = cleaned.split(/\s+/);

  if (words.length < 5 || words.length > 25) {
    return false;
  }

  if (!/[.!?]$/.test(cleaned)) {
    return false;
  }

  return true;
};

// Extract Groq's suggested retry delay, if provided.
const getCooldownDuration = (error) => {
  const message = error.message || "";
  const match = message.match(/in\s+(?:(\d+)m)?\s*(?:(\d+)s)?/i);

  if (match && (match[1] || match[2])) {
    const minutes = Number(match[1] || 0);
    const seconds = Number(match[2] || 0);

    return (minutes * 60 + seconds) * 1000;
  }

  return DEFAULT_COOLDOWN_MS;
};

const generateBallCommentary = async (ball, match, broadcast) => {
  // Generate AI commentary only once every three balls.
  if (Number(ball.seq) % 3 !== 0) {
    return;
  }

  // Stop requests while the rate-limit cooldown is active.
  if (Date.now() < cooldownUntil) {
    if (!cooldownLogged) {
      console.log("Groq cooldown active. Skipping AI commentary requests.");
      cooldownLogged = true;
    }
    return;
  }

  try {
    if (!process.env.GROQ_API_KEY) {
      console.error("AI commentary skipped: GROQ_API_KEY is missing");
      return;
    }

    const prompt = `
You are a professional cricket commentator.

Write exactly ONE complete sentence of cricket commentary.

Facts:
- Batting team: ${match.battingTeam}
- Bowling team: ${match.bowlingTeam}
- Innings: ${ball.innings}
- Over: ${ball.over}.${ball.ballInOver}
- Runs on this ball: ${ball.runs}
- Wicket: ${ball.isWicket ? "Yes" : "No"}
- Current score: ${match.runs}/${match.wickets}

Rules:
- Use 8 to 20 words.
- Mention only facts provided above.
- Clearly mention a wicket if one occurred.
- Never invent player names or events.
- Return only one complete sentence.
`;

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: "Generate one complete, factual cricket commentary sentence.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 400,
    });

    const commentary =
      completion.choices?.[0]?.message?.content?.trim();

    if (!isValidCommentary(commentary)) {
      console.error(
        `Invalid AI commentary for ball ${ball.seq}. Keeping fallback commentary.`
      );
      return;
    }

    const updatedBall = await Ball.findByIdAndUpdate(
      ball._id,
      { $set: { commentary } },
      { returnDocument: "after" }
    );

    if (!updatedBall) {
      console.error(`Ball ${ball.seq} was not found in MongoDB.`);
      return;
    }

    broadcast({
      type: "commentary_update",
      matchId: ball.match.toString(),
      seq: ball.seq,
      innings: ball.innings,
      commentary,
    });

    console.log(
      `AI commentary generated for ball ${ball.seq}: ${commentary}`
    );
  } catch (error) {
    if (error.status === 429 || error.code === "rate_limit_exceeded") {
      const cooldown = getCooldownDuration(error);

      cooldownUntil = Date.now() + cooldown;
      cooldownLogged = false;

      console.error(
        `Groq rate limit reached. AI commentary paused for ${Math.ceil(
          cooldown / 60000
        )} minutes.`
      );

      return;
    }

    console.error("AI commentary error:", error.message);
  }
};

module.exports = { generateBallCommentary };
