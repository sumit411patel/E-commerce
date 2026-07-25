/**
 * @file auth.routes.js
 * @description Authentication & User Profile Routes.
 */

const express = require("express");
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  verifyOTP,
  resetPassword,
  updatePassword,
  updateProfile,
} = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");
const {
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  updatePasswordValidation,
  updateProfileValidation,
} = require("../validators/auth.validator");

// Public Routes
router.post("/register", registerValidation, register);
router.post("/login", loginValidation, login);
router.post("/logout", logout);
router.post("/forgot-password", forgotPasswordValidation, forgotPassword);
router.post("/verify-otp", verifyOTP);
router.post("/reset-password", resetPassword);
router.post("/reset-password/:token", resetPasswordValidation, resetPassword);

// Protected Routes (Requires logged in user)
router.use(protect);
router.get("/me", getMe);
router.patch("/update-password", updatePasswordValidation, updatePassword);
router.patch("/update-profile", updateProfileValidation, updateProfile);

module.exports = router;
