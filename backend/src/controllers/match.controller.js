
require("dotenv").config();

const mongoose = require("mongoose");
const Groq = require("groq-sdk");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "not-configured",
  maxRetries: 0,
  timeout: 15000,
});

// Cache identical questions for 30 seconds per match.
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

// Generate a local answer using actual match data.
const generateLocalAnswer = (match, recentBalls, question) => {
  const q = question.toLowerCase();

  const overs =
    `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

  if (/score|runs|how many runs/.test(q)) {
    return `${match.battingTeam} have scored ${match.runs}/${match.wickets} in ${overs} overs.`;
  }

  if (/wicket/.test(q)) {
    return `${match.battingTeam} have lost ${match.wickets} wickets and scored ${match.runs} runs in ${overs} overs.`;
  }

  if (/over|overs|balls/.test(q)) {
    return `The match is currently at ${overs} overs, with ${match.legalBalls} legal deliveries completed.`;
  }

  if (/target|chase|required|need to win/.test(q)) {
    if (match.innings === 2 && match.target > 0) {
      const required = Math.max(0, match.target - match.runs);

      return `The target is ${match.target} runs. ${match.battingTeam} need ${required} more runs to reach the target.`;
    }

    return "The second innings target has not been set yet.";
  }

  if (/status|live|winner|result|won/.test(q)) {
    if (match.status === "completed") {
      return `The match is completed. Result: ${match.result || "Result unavailable"}.`;
    }

    return `${match.teamA} are playing ${match.teamB}. The match is currently ${match.status}.`;
  }

  if (/recent|last ball|latest|what happened/.test(q)) {
    if (!recentBalls.length) {
      return "No delivery information is available yet.";
    }

    return "Recent deliveries: " +
      recentBalls.slice(-5).map((ball) =>
        `Over ${ball.over}: ${ball.wicket ? "Wicket" : `${ball.runs} runs`}`
      ).join("; ");
  }

  return `Current match summary: ${match.teamA} vs ${match.teamB}. Score: ${match.runs}/${match.wickets} in ${overs} overs. Batting team: ${match.battingTeam}. Bowling team: ${match.bowlingTeam}. Match status: ${match.status}. Ask me about the score, wickets, overs, target or recent deliveries.`;
};

// Ask questions using Groq, with a local fallback.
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

    const match = await Match.findById(id).lean();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const normalizedQuestion = question.trim().toLowerCase();
    const cacheKey = `${id}:${normalizedQuestion}`;
    const now = Date.now();

    const cached = answerCache.get(cacheKey);

    if (cached && now < cached.expiresAt) {
      return res.status(200).json({
        success: true,
        answer: cached.answer,
        source: cached.source,
        model: cached.model,
      });
    }

    if (cached) {
      answerCache.delete(cacheKey);
    }

    const balls = await Ball.find({ match: id })
      .sort({ seq: -1 })
      .limit(12)
      .lean();

    balls.reverse();

    const overs =
      `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

    const recentBalls = balls.map((ball) => ({
      sequence: ball.seq,
      innings: ball.innings,
      over: `${ball.over}.${ball.ballInOver}`,
      runs: ball.runs,
      wicket: ball.isWicket,
      commentary: (ball.commentary || "").slice(0, 120),
    }));

    let answer = null;
    let source = "Local match-data fallback";
    let model = "Local match assistant";

    // Try Groq first when an API key is configured.
    if (process.env.GROQ_API_KEY) {
      try {
        const completion = await groq.chat.completions.create({
          model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
          messages: [
            {
              role: "system",
              content: `
You are Krikbuzz Live, an intelligent cricket match assistant.

Answer accurately using only the supplied match data.
Never invent scores, players, statistics or events.
If information is unavailable, say so clearly.
Distinguish facts from predictions.
Keep answers concise.
`,
            },
            {
              role: "user",
              content: JSON.stringify({
                match: {
                  matchName: match.matchName,
                  teamA: match.teamA,
                  teamB: match.teamB,
                  status: match.status,
                  innings: match.innings,
                  battingTeam: match.battingTeam,
                  bowlingTeam: match.bowlingTeam,
                  runs: match.runs,
                  wickets: match.wickets,
                  overs,
                  target: match.target,
                  result: match.result,
                },
                recentDeliveries: recentBalls,
                question: question.trim(),
              }),
            },
          ],
          temperature: 0.2,
          max_completion_tokens: 300,
        });

        answer = completion.choices?.[0]?.message?.content?.trim();

        if (answer) {
          source = "Groq LLM with MongoDB match context";
          model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
        }
      } catch (error) {
        console.warn(
          "Groq unavailable. Using local match assistant:",
          error.status || error.message
        );
      }
    }

    // Fallback when Groq quota is exhausted or unavailable.
    if (!answer) {
      answer = generateLocalAnswer(
        match,
        recentBalls,
        normalizedQuestion
      );
    }

    if (answerCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = answerCache.keys().next().value;
      answerCache.delete(oldestKey);
    }

    answerCache.set(cacheKey, {
      answer,
      source,
      model,
      expiresAt: now + CACHE_DURATION,
    });

    return res.status(200).json({
      success: true,
      answer,
      source,
      model,
    });
  } catch (error) {
    console.error("Ask Match error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to answer this question right now.",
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
