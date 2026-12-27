
const mongoose = require("mongoose");

const Chat = require("../models/Chat");
const Match = require("../models/Match");

// Maximum 2 messages per 10 seconds per user.
const messageWindows = new Map();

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

// Basic local moderation. No external AI quota required.
const moderateMessage = (text) => {
  const normalized = text.toLowerCase();

  const blockedPatterns = [
    /\b(kill yourself|go kill yourself)\b/i,
    /\b(i will kill you|i'll kill you)\b/i,
    /\b(nazi propaganda)\b/i,
  ];

  return !blockedPatterns.some((pattern) =>
    pattern.test(normalized)
  );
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

    if (!moderateMessage(text)) {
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
