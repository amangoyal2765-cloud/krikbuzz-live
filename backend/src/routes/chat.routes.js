const express = require("express");
const router = express.Router();

const {
  getChatMessages,
  sendChatMessage,
} = require("../controllers/chat.controller");

const { verifyJWT } = require("../middleware/auth.middleware");

router.get("/:matchId", verifyJWT, getChatMessages);
router.post("/:matchId", verifyJWT, sendChatMessage);

module.exports = router;
