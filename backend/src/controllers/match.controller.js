require("dotenv").config();
const mongoose = require("mongoose");
const Groq = require("groq-sdk");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 1,
  timeout: 30000,
});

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

// Ask questions using Groq LLM and actual match data
const askMatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { question } = req.body;

    // Validate match ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
    }

    // Validate question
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

    // Check API configuration
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({
        success: false,
        message: "Groq API key is not configured",
      });
    }

    // Retrieve match
    const match = await Match.findById(id).lean();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    // Retrieve the latest 36 deliveries
    const balls = await Ball.find({ match: id })
      .sort({ seq: -1 })
      .limit(36)
      .lean();

    // Restore chronological order
    balls.reverse();

    // Prepare match context
    const matchContext = {
      matchName: match.matchName,
      teamA: match.teamA,
      teamB: match.teamB,
      status: match.status,
      innings: match.innings,
      battingTeam: match.battingTeam,
      bowlingTeam: match.bowlingTeam,
      currentRuns: match.runs,
      currentWickets: match.wickets,
      legalBalls: match.legalBalls,
      overs: `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`,
      target: match.target,
      firstInningsRuns: match.firstInningsRuns,
      result: match.result,
      currentSequence: match.currentSequence,
    };

    // Prepare recent ball-by-ball context
    const recentBalls = balls.map((ball) => ({
      sequence: ball.seq,
      innings: ball.innings,
      over: ball.over,
      ball: ball.ballInOver,
      batsman: ball.batsman,
      bowler: ball.bowler,
      runs: ball.runs,
      extras: ball.extras,
      wicket: ball.isWicket,
      wicketType: ball.wicketType,
      commentary: ball.commentary,
    }));

    const systemPrompt = `
You are Krikbuzz Live, an intelligent cricket match assistant.

Answer the user's cricket questions naturally and accurately.

IMPORTANT RULES:

1. Use only the supplied match context and ball records.
2. Never invent scores, wickets, players, statistics, events or results.
3. If the requested information is not available, clearly say that the available match data does not contain it.
4. Clearly distinguish confirmed facts from your own cricket analysis.
5. For questions about the winner, use the stored match result only if the match is completed.
6. Do not claim a match is live if its status is completed.
7. Use recent ball records when answering questions about recent deliveries.
8. Do not assume the recent ball list contains the entire innings.
9. Keep answers concise and easy to understand.
10. If asked for a prediction, explain that it is an estimate, not a confirmed result.

You are answering about this specific match, not general cricket unless asked.
`;

    const userPrompt = `
MATCH DATA:

${JSON.stringify(matchContext, null, 2)}

RECENT BALL-BY-BALL DATA:

${JSON.stringify(recentBalls, null, 2)}

USER QUESTION:

${question.trim()}
`;

    // Call Groq LLM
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
      max_completion_tokens: 600,
    });

    const answer =
      completion.choices?.[0]?.message?.content?.trim();

    if (!answer) {
      throw new Error("Groq returned an empty response");
    }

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

    // Start the simulator for the new match.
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
