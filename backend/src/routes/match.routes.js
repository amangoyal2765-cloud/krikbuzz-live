
const express = require("express");
const router = express.Router();

const {
  getMatches,
  getMatchBalls,
  askMatch,
  createDemoMatch,
} = require("../controllers/match.controller");

const { verifyJWT } = require("../middleware/auth.middleware");
const { verifyAdmin } = require("../middleware/admin.middleware");

// Get all matches
router.get("/", getMatches);

// Get ball history after a sequence number
router.get("/:id/balls", getMatchBalls);

// Ask questions about a match
router.post("/:id/ask", askMatch);

// Create demo match (admin only)
router.post("/demo", verifyJWT, verifyAdmin, createDemoMatch);

module.exports = router;
