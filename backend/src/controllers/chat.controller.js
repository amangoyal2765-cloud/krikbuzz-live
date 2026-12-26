
require("dotenv").config();

const mongoose = require("mongoose");
const Groq = require("groq-sdk");

const Chat = require("../models/Chat");
const Match = require("../models/Match");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
  timeout: 10000,
});

// Maximum 2 messages per 10 seconds per user.
const messageWindows = new Map();

// Cache moderation results for identical messages.
const moderationCache = new Map();

const CACHE_DURATION = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 500;

// Pause Groq moderation requests after a rate-limit error.
const GROQ_COOLDOWN_MS = 15 * 60 * 1000;

let groqCooldownUntil = 0;
let cooldownLogged = false;

const checkRateLimit = (userId) => {
  const now = Date.now();
  const windowMs = 10000;
  const maxMessages = 2;

  const timestamps = messageWindows.get(userId) || [];

  const recentMessages = timestamps.filter(
    (timestamp) => now - timestamp < windowMs
  );

  if (recentMessages.length >= maxMessages) {
    messageWindows.set(userId, recentMessages);
    return false;
  }

  recentMessages.push(now);
  messageWindows.set(userId, recentMessages);

  return true;
};

// Check message content using Groq moderation.
const moderateMessage = async (text) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Groq API key is not configured");
  }

  // Stop requests while Groq is in cooldown.
  if (Date.now() < groqCooldownUntil) {
    throw new Error("Groq moderation is in cooldown.");
  }

  const normalizedText = text.trim().toLowerCase();
  const now = Date.now();

  // Reuse a recent moderation result for identical text.
  const cached = moderationCache.get(normalizedText);

  if (cached && now < cached.expiresAt) {
    console.log("Using cached moderation result.");
    return cached.allowed;
  }

  if (cached) {
    moderationCache.delete(normalizedText);
  }

  let response;

  try {
    response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      temperature: 0,
      max_completion_tokens: 20,
      messages: [
        {
          role: "system",
          content: `
You are a content moderation classifier.

Classify the user's message as either ALLOW or BLOCK.

BLOCK:
- Threats or encouragement of violence
- Hate speech
- Targeted harassment
- Sexual harassment
- Explicit sexual content

ALLOW:
- Normal cricket discussion
- Criticism and disagreement
- Celebrations
- Harmless jokes

Return exactly one word:
ALLOW or BLOCK.
Do not explain your decision.
          `,
        },
        {
          role: "user",
          content: text,
        },
      ],
    });
  } catch (error) {
    if (
      error.status === 429 ||
      error.code === "rate_limit_exceeded"
    ) {
      groqCooldownUntil = Date.now() + GROQ_COOLDOWN_MS;

      if (!cooldownLogged) {
        console.warn(
          "Groq moderation quota exhausted. " +
          "Pausing moderation requests for 15 minutes."
        );

        cooldownLogged = true;
      }
    }

    throw error;
  }

  const result = response.choices[0]?.message?.content
    ?.trim()
    .toUpperCase();

  console.log("Groq moderation output:", result);

  let allowed;

  if (result?.startsWith("ALLOW")) {
    allowed = true;
  } else if (result?.startsWith("BLOCK")) {
    allowed = false;
  } else {
    throw new Error(`Unexpected moderation output: ${result}`);
  }

  // Remove the oldest entry if the cache is full.
  if (moderationCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = moderationCache.keys().next().value;
    moderationCache.delete(oldestKey);
  }

  moderationCache.set(normalizedText, {
    allowed,
    expiresAt: now + CACHE_DURATION,
  });

  return allowed;
};

// Get recent messages for a match.
const getChatMessages = async (req, res) => {
  try {
    const { matchId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(matchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
    }

    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const messages = await Chat.find({ match: matchId })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("user", "name role")
      .lean();

    return res.status(200).json({
      success: true,
      messages: messages.reverse(),
    });
  } catch (error) {
    console.error("Fetch chat error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch chat messages",
    });
  }
};

// Send a new chat message.
const sendChatMessage = async (req, res) => {
  try {
    const { matchId } = req.params;
    const text = req.body.text?.trim();

    if (!mongoose.Types.ObjectId.isValid(matchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
    }

    if (!text || text.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Message must contain 1 to 500 characters",
      });
    }

    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const userId = req.user._id.toString();

    if (!checkRateLimit(userId)) {
      return res.status(429).json({
        success: false,
        message: "You can send only 2 messages every 10 seconds",
      });
    }

    let allowed;

    try {
      allowed = await moderateMessage(text);
    } catch (moderationError) {
      console.error("Moderation error:", moderationError.message);

      return res.status(503).json({
        success: false,
        message: "Message moderation is temporarily unavailable. Try again.",
      });
    }

    if (!allowed) {
      return res.status(422).json({
        success: false,
        message: "Your message was rejected by chat moderation",
      });
    }

    const savedMessage = await Chat.create({
      match: matchId,
      user: req.user._id,
      name: req.user.name,
      text,
    });

    const message = {
      _id: savedMessage._id,
      matchId,
      userId,
      name: savedMessage.name,
      text: savedMessage.text,
      createdAt: savedMessage.createdAt,
    };

    if (req.app.locals.broadcastChat) {
      req.app.locals.broadcastChat(message);
    }

    return res.status(201).json({
      success: true,
      message: "Chat message sent successfully",
      chatMessage: message,
    });
  } catch (error) {
    console.error("Send chat error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send chat message",
    });
  }
};

module.exports = {
  getChatMessages,
  sendChatMessage,
};
