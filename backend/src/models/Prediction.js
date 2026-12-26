const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
  {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    innings: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    over: {
      type: Number,
      required: true,
      min: 0,
      max: 19,
    },
    bucket: {
      type: String,
      required: true,
      enum: ["0-5", "6-10", "11+"],
    },
    actualRuns: {
      type: Number,
      default: null,
    },
    points: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["pending", "correct", "incorrect"],
      default: "pending",
    },
  },
  { timestamps: true }
);

predictionSchema.index(
  { match: 1, user: 1, innings: 1, over: 1 },
  { unique: true }
);

predictionSchema.index({ user: 1, points: -1 });
predictionSchema.index({ match: 1, innings: 1, over: 1 });

module.exports = mongoose.model("Prediction", predictionSchema);
