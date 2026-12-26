
require("dotenv").config();

const mongoose = require("mongoose");
const Groq = require("groq-sdk");

const Chat = require("../models/Chat");
const Match = require("../models/Match");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 1,
  timeout: 15000,
});

// Rate limiter: maximum 5 messages per 10 seconds per user.
const messageWindows = new Map();

const checkRateLimit = (userId) => {
  const now = Date.now();
  const windowMs = 10000;
  const maxMessages = 2

  const timestamps = messageWindows.get(userId) || [];

  const recentMessages = timestamps.filter(
    (timestamp) => now - timestamp < windowMs
  );

  console.log(
    `Rate limit check | User: ${userId} | ` +
    `Recent messages: ${recentMessages.length}`
  );

  if (recentMessages.length >= maxMessages) {
    messageWindows.set(userId, recentMessages);

    console.log("Rate limit exceeded:", userId);
    return false;
  }

  recentMessages.push(now);
  messageWindows.set(userId, recentMessages);

  console.log(
    `Message allowed | User: ${userId} | ` +
    `Count: ${recentMessages.length}/5`
  );

  return true;
};

// Check message content using Groq moderation.
const moderateMessage = async (text) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Groq API key is not configured");
  }

  const response = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    temperature: 0,
    max_completion_tokens: 100,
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

  const result = response.choices[0]?.message?.content
    ?.trim()
    .toUpperCase();

  console.log("Groq moderation output:", result);

  if (result?.startsWith("ALLOW")) return true;
  if (result?.startsWith("BLOCK")) return false;

  throw new Error(`Unexpected moderation output: ${result}`);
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

    // Check rate limit BEFORE calling AI moderation.
    if (!checkRateLimit(userId)) {
      return res.status(429).json({
        success: false,
        message: "You can send only 5 messages every 10 seconds",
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
