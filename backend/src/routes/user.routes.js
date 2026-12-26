
const express = require("express");

const router = express.Router();

// Controllers
const {
  registerUser,
  loginUser,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
} = require("../controllers/user.controller");

// Middlewares
const { verifyJWT } = require("../middleware/auth.middleware");
const { verifyAdmin } = require("../middleware/admin.middleware");

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Password recovery routes
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyResetOtp);
router.post("/reset-password", resetPassword);

// Protected route
router.get("/me", verifyJWT, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

// Admin-only route
router.get("/admin", verifyJWT, verifyAdmin, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome Admin! You have access.",
    user: req.user,
  });
});

module.exports = router;