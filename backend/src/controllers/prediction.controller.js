
const mongoose = require("mongoose");
const Match = require("../models/Match");
const Prediction = require("../models/Prediction");

// Submit a prediction
const submitPrediction = async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const { matchId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(matchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID",
      });
    }

    if (![1, 2].includes(innings)) {
      return res.status(400).json({
        success: false,
        message: "Invalid innings",
      });
    }

    if (!Number.isInteger(over) || over < 0 || over > 19) {
      return res.status(400).json({
        success: false,
        message: "Invalid over",
      });
    }

    if (!["0-5", "6-10", "11+"].includes(bucket)) {
      return res.status(400).json({
        success: false,
        message: "Invalid prediction bucket",
      });
    }

    const match = await Match.findById(matchId);

    if (!match || match.status !== "live") {
      return res.status(404).json({
        success: false,
        message: "Live match not found",
      });
    }

    if (innings !== match.innings) {
      return res.status(400).json({
        success: false,
        message: "This innings is not currently active",
      });
    }

    // Predict the next over, not an over that has already started.
    const expectedOver =
      Math.floor(match.legalBalls / 6) +
      (match.legalBalls % 6 === 0 ? 0 : 1);

    if (over !== expectedOver || over > 19) {
      return res.status(400).json({
        success: false,
        message: "Predictions are closed for this over",
      });
    }

    const prediction = await Prediction.create({
      match: matchId,
      user: req.user._id,
      innings,
      over,
      bucket,
    });

    return res.status(201).json({
      success: true,
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already predicted this over",
      });
    }

    console.error("Prediction error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit prediction",
    });
  }
};

// Fetch predictions of the logged-in user
const getMyPredictions = async (req, res) => {
  try {
    const predictions = await Prediction.find({
      user: req.user._id,
    })
      .populate("match", "matchName teamA teamB status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      predictions,
    });
  } catch (error) {
    console.error("Fetch predictions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch predictions",
    });
  }
};

// Fetch overall prediction leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Prediction.aggregate([
      {
        $group: {
          _id: "$user",
          points: { $sum: "$points" },
          predictions: { $sum: 1 },
          correctPredictions: {
            $sum: {
              $cond: [
                { $eq: ["$status", "correct"] },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: "$user",
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          points: 1,
          predictions: 1,
          correctPredictions: 1,
        },
      },
      {
        $sort: {
          points: -1,
          correctPredictions: -1,
        },
      },
      {
        $limit: 50,
      },
    ]);

    const rankedLeaderboard = leaderboard.map((player, index) => ({
      rank: index + 1,
      ...player,
    }));

    return res.status(200).json({
      success: true,
      leaderboard: rankedLeaderboard,
    });
  } catch (error) {
    console.error("Leaderboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch leaderboard",
    });
  }
};

module.exports = {
  submitPrediction,
  getMyPredictions,
  getLeaderboard,
};
