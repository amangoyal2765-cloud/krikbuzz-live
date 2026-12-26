
require("dotenv").config();

const mongoose = require("mongoose");
const Groq = require("groq-sdk");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
  timeout: 15000,
});

// Cache identical questions for two minutes per match.
const answerCache = new Map();
const CACHE_DURATION = 30 * 1000;
const MAX_CACHE_SIZE = 200;

// Get all matches
const getMatches = async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    console.error("Get matches error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch matches",
    });
  }
};

// Get ball history after a particular sequence number
const getMatchBalls = async (req, res) => {
  try {
    const { id } = req.params;
    const since = Number(req.query.since ?? 0);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
    }

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        success: false,
        message: "since must be a non-negative integer",
      });
    }

    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const balls = await Ball.find({
      match: id,
      seq: { $gt: since },
    }).sort({ seq: 1 });

    return res.status(200).json({
      success: true,
      matchId: id,
      since,
      currentSequence: match.currentSequence,
      count: balls.length,
      balls,
    });
  } catch (error) {
    console.error("Get match balls error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch ball history",
    });
  }
};

// Ask questions using Groq and actual match data.
const askMatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { question } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
    }

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Question must contain 1 to 500 characters",
      });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({
        success: false,
        message: "Groq API key is not configured",
      });
    }

    const normalizedQuestion = question.trim().toLowerCase();
    const cacheKey = `${id}:${normalizedQuestion}`;
    const now = Date.now();

    // Reuse a recent answer to avoid another Groq request.
    const cached = answerCache.get(cacheKey);

    if (cached && now < cached.expiresAt) {
      console.log("Ask Match: Returning cached answer.");

      return res.status(200).json({
        success: true,
        answer: cached.answer,
        source: "Cached Groq response with MongoDB match context",
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      });
    }

    if (cached) {
      answerCache.delete(cacheKey);
    }

    const match = await Match.findById(id).lean();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    // Retrieve only the latest 12 deliveries.
    const balls = await Ball.find({ match: id })
      .sort({ seq: -1 })
      .limit(12)
      .lean();

    balls.reverse();

    const matchContext = {
      matchName: match.matchName,
      teamA: match.teamA,
      teamB: match.teamB,
      status: match.status,
      innings: match.innings,
      battingTeam: match.battingTeam,
      bowlingTeam: match.bowlingTeam,
      runs: match.runs,
      wickets: match.wickets,
      overs: `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`,
      target: match.target,
      firstInningsRuns: match.firstInningsRuns,
      result: match.result,
    };

    const recentBalls = balls.map((ball) => ({
      sequence: ball.seq,
      innings: ball.innings,
      over: `${ball.over}.${ball.ballInOver}`,
      runs: ball.runs,
      wicket: ball.isWicket,
      commentary: (ball.commentary || "").slice(0, 120),
    }));

    const systemPrompt = `
You are Krikbuzz Live, an intelligent cricket match assistant.

Answer accurately using only the supplied match data.

Rules:
- Never invent scores, players, statistics, events or results.
- If information is unavailable, say so clearly.
- Distinguish confirmed facts from predictions.
- Use the stored result only when the match is completed.
- Do not claim a completed match is live.
- Use recent deliveries for questions about recent events.
- Keep answers concise.
- Predictions must be identified as estimates.

Answer about this specific match.
`;

    const userPrompt = `
MATCH DATA:
${JSON.stringify(matchContext)}

RECENT DELIVERIES:
${JSON.stringify(recentBalls)}

USER QUESTION:
${question.trim()}
`;

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      temperature: 0.2,
      max_completion_tokens: 300,
    });

    const answer =
      completion.choices?.[0]?.message?.content?.trim();

    if (!answer) {
      throw new Error("Groq returned an empty response");
    }

    // Remove oldest cache entry if the cache is full.
    if (answerCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = answerCache.keys().next().value;
      answerCache.delete(oldestKey);
    }

    answerCache.set(cacheKey, {
      answer,
      expiresAt: now + CACHE_DURATION,
    });

    console.log("Ask Match: New Groq response generated.");

    return res.status(200).json({
      success: true,
      answer,
      source: "Groq LLM with MongoDB match context",
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    });

  } catch (error) {
    console.error(
      "Ask Match LLM error:",
      error.status || "",
      error.message
    );

    if (error.status === 429 || error.code === "rate_limit_exceeded") {
      return res.status(429).json({
        success: false,
        message: "AI request limit reached. Please try again later.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to generate an answer right now. Please try again.",
    });
  }
};

// Create demo match (admin only)
const createDemoMatch = async (req, res) => {
  try {
    const match = await Match.create({
      matchName: "Krikbuzz Live Demo",
      teamA: "India",
      teamB: "Australia",
      status: "live",
      innings: 1,
      battingTeam: "India",
      bowlingTeam: "Australia",
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      currentSequence: 0,
      firstInningsRuns: 0,
      target: 0,
    });

    const { startMatchSimulator } = require("../services/matchSimulator");

    startMatchSimulator(match._id, req.app.locals.broadcast);

    return res.status(201).json({
      success: true,
      message: "New demo match created successfully",
      match,
    });
  } catch (error) {
    console.error("Create demo match error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create demo match",
    });
  }
};

module.exports = {
  getMatches,
  getMatchBalls,
  askMatch,
  createDemoMatch,
};
