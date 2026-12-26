const express = require("express");
const router = express.Router();

const {
  submitPrediction,
  getMyPredictions,
  getLeaderboard
} = require("../controllers/prediction.controller");

const { verifyJWT } = require("../middleware/auth.middleware");

// Leaderboard
router.get("/leaderboard", getLeaderboard);

// User predictions
router.get("/my", verifyJWT, getMyPredictions);

// Submit prediction
router.post("/:matchId", verifyJWT, submitPrediction);

module.exports = router;