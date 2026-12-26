
const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
  {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },
    innings: {
      type: Number,
      required: true,
    },
    seq: {
      type: Number,
      required: true,
      min: 1,
    },
    over: {
      type: Number,
      required: true,
      min: 0,
    },
    ballInOver: {
      type: Number,
      required: true,
      min: 1,
    },
    batsman: {
      type: String,
      default: "",
    },
    bowler: {
      type: String,
      default: "",
    },
    runs: {
      type: Number,
      default: 0,
      min: 0,
    },
    extras: {
      type: Number,
      default: 0,
      min: 0,
    },
    isWicket: {
      type: Boolean,
      default: false,
    },
    wicketType: {
      type: String,
      default: "",
    },
    isLegal: {
      type: Boolean,
      default: true,
    },
    commentary: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Prevent duplicate sequence numbers within the same match.
ballSchema.index({ match: 1, seq: 1 }, { unique: true });

// Retrieve balls in chronological order.
ballSchema.index({ match: 1, innings: 1, seq: 1 });

const Ball = mongoose.model("Ball", ballSchema);

module.exports = Ball;
