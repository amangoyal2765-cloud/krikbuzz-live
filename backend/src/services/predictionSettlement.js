
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const getBucket = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

const settlePredictions = async (matchId, innings, over) => {
  try {
    // Fetch all deliveries from the completed over.
    const balls = await Ball.find({
      match: matchId,
      innings,
      over,
    }).sort({ seq: 1 });

    if (balls.length === 0) {
      console.log(
        `No balls found | Innings ${innings} | Over ${over}`
      );

      return {
        success: false,
        updated: 0,
      };
    }

    // Calculate total runs scored in the over.
    const actualRuns = balls.reduce(
      (total, ball) =>
        total + (ball.runs || 0) + (ball.extras || 0),
      0
    );

    const actualBucket = getBucket(actualRuns);

    // Settle correct predictions.
    const correctResult = await Prediction.updateMany(
      {
        match: matchId,
        innings,
        over,
        status: "pending",
        bucket: actualBucket,
      },
      {
        $set: {
          actualRuns,
          status: "correct",
          points: 10,
        },
      }
    );

    // Settle incorrect predictions.
    const incorrectResult = await Prediction.updateMany(
      {
        match: matchId,
        innings,
        over,
        status: "pending",
        bucket: { $ne: actualBucket },
      },
      {
        $set: {
          actualRuns,
          status: "incorrect",
          points: 0,
        },
      }
    );

    const updated =
      correctResult.modifiedCount +
      incorrectResult.modifiedCount;

    console.log(
      `Predictions settled | Innings ${innings} | ` +
      `Over ${over} | Runs ${actualRuns} | ` +
      `Bucket ${actualBucket} | Updated ${updated}`
    );

    return {
      success: true,
      actualRuns,
      actualBucket,
      updated,
    };
  } catch (error) {
    console.error(
      "Prediction settlement failed:",
      error.message
    );

    throw error;
  }
};

module.exports = { settlePredictions };
