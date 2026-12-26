
const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
      index: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

// Fetch messages in chronological order.
chatSchema.index({ match: 1, createdAt: -1 });

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;
