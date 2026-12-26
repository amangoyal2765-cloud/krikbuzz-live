
const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema(
  {
    matchName: {
      type: String,
      required: true,
      trim: true,
    },

    teamA: {
      type: String,
      required: true,
    },

    teamB: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming",
    },

    innings: {
      type: Number,
      default: 1,
    },

    battingTeam: {
      type: String,
      default: "",
    },

    bowlingTeam: {
      type: String,
      default: "",
    },

    runs: {
      type: Number,
      default: 0,
      min: 0,
    },

    wickets: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },

    legalBalls: {
      type: Number,
      default: 0,
      min: 0,
    },

    target: {
      type: Number,
      default: null,
    },

    firstInningsRuns: {
      type: Number,
      default: null,
    },

    currentSequence: {
      type: Number,
      default: 0,
    },

    result: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Match = mongoose.model("Match", matchSchema);

module.exports = Match;
