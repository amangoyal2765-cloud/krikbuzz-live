
require("dotenv").config();

const Groq = require("groq-sdk");
const Ball = require("../models/Ball");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
  timeout: 10000,
});

const COOLDOWN_MS = 15 * 60 * 1000;

let cooldownUntil = 0;
let cooldownLogged = false;
let commentaryRequestInProgress = false;

const generateBallCommentary = async (ball, match, broadcast) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return;
    }

    // Stop requests while Groq quota is exhausted.
    if (Date.now() < cooldownUntil) {
      return;
    }

    // Generate commentary only for important deliveries.
    const isBoundary = ball.runs === 4 || ball.runs === 6;
    const isWicket = ball.isWicket;
    const isMilestoneBall = Number(ball.seq) % 12 === 0;

    if (!isBoundary && !isWicket && !isMilestoneBall) {
      return;
    }

    // Prevent overlapping AI requests.
    if (commentaryRequestInProgress) {
      return;
    }

    commentaryRequestInProgress = true;

    const prompt = `
You are a professional cricket commentator.

Write one short, natural ball-by-ball commentary sentence.

Facts:
- Batting team: ${match.battingTeam}
- Bowling team: ${match.bowlingTeam}
- Innings: ${ball.innings}
- Over: ${ball.over}.${ball.ballInOver}
- Runs on this ball: ${ball.runs}
- Wicket: ${ball.isWicket ? "Yes" : "No"}
- Total score: ${match.runs}/${match.wickets}

Rules:
- Use only the facts provided.
- Maximum 25 words.
- Clearly describe a wicket if one occurred.
- Do not invent player names or match events.
- Return only the commentary sentence.
`;

    try {
      const completion = await groq.chat.completions.create({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
        messages: [
          {
            role: "system",
            content: "Generate factual, concise cricket commentary.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.5,
        max_tokens: 70,
      });

      const commentary =
        completion.choices?.[0]?.message?.content?.trim();

      if (!commentary) {
        console.warn("AI returned empty commentary.");
        return;
      }

      await Ball.findByIdAndUpdate(ball._id, {
        $set: { commentary },
      });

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
      if (
        error.status === 429 ||
        error.message?.includes("rate_limit_exceeded")
      ) {
        cooldownUntil = Date.now() + COOLDOWN_MS;

        if (!cooldownLogged) {
          console.warn(
            "Groq rate limit reached. AI commentary paused for 15 minutes."
          );

          cooldownLogged = true;
        }

        return;
      }

      console.error("AI commentary error:", error.message);
    } finally {
      commentaryRequestInProgress = false;
    }
  } catch (error) {
    console.error("Commentary service error:", error.message);
    commentaryRequestInProgress = false;
  }
};

module.exports = { generateBallCommentary };
