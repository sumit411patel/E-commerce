/**
 * @file auth.controller.js
 * @description Controllers for authentication & profile operations.
 */

const User = require("../models/User.model");
const Cart = require("../models/Cart.model");
const Wishlist = require("../models/Wishlist.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");
const { createSendToken } = require("../utils/jwt.util");
const crypto = require("crypto");

/**
 * @desc    Register a new user (Customer or Salesperson)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = catchAsync(async (req, res, next) => {
  const { firstName, lastName, email, password, phone, role, storeName, storeDescription } = req.body;

  // 1) Prevent self-registering as admin
  const requestedRole = role || "customer";
  if (requestedRole === "admin") {
    return next(new AppError("Admin account cannot be created via public registration.", 400));
  }

  // 2) Check if email is already registered
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError("An account with this email address already exists.", 400));
  }

  // 3) Create user
  const newUser = await User.create({
    firstName,
    lastName,
    email,
    password,
    phone,
    role: requestedRole,
    storeName: requestedRole === "salesperson" ? storeName : undefined,
    storeDescription: requestedRole === "salesperson" ? storeDescription : undefined,
  });

  // 4) Auto-create Cart and Wishlist if customer
  if (newUser.role === "customer") {
    await Cart.create({ user: newUser._id, items: [] });
    await Wishlist.create({ user: newUser._id, products: [] });
  }

  // 5) Respond with JWT token
  createSendToken(newUser, 201, res, "Registration successful!");
});

/**
 * @desc    Log in existing user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  // 1) Validate presence of email and password
  if (!email || !password) {
    return next(new AppError("Please provide both email and password.", 400));
  }

  // 2) Find user & include password field for comparison
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError("Invalid email or password.", 401));
  }

  // 3) Check if user account is active
  if (!user.isActive) {
    return next(new AppError("Your account has been deactivated. Please contact support.", 403));
  }

  // 4) Send JWT token
  createSendToken(user, 200, res, "Login successful!");
});

/**
 * @desc    Log out current user (clear cookie)
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logout = catchAsync(async (req, res) => {
  res.cookie("jwt", "loggedout", {
    expires: new Date(Date.now() + 10 * 1000), // Expires in 10 seconds
    httpOnly: true,
  });

  return sendSuccess(res, 200, "Successfully logged out.");
});

/**
 * @desc    Get profile of currently logged-in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id);
  return sendSuccess(res, 200, "User profile fetched successfully.", { user });
});

const sendEmail = require("../utils/sendEmail.util");

/**
 * @desc    Request 6-digit OTP for password reset
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = catchAsync(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new AppError("Please provide a valid email address.", 400));
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    return next(new AppError("No account registered with that email address.", 404));
  }

  // Generate 6-digit OTP
  const otp = user.createPasswordResetOTP();
  await user.save({ validateBeforeSave: false });

  // Send Email via Nodemailer SMTP using .env credentials
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
      <h2 style="color: #4f46e5; text-align: center; margin-bottom: 8px;">ShopMart Marketplace</h2>
      <h3 style="color: #0f172a; text-align: center; margin-top: 0;">Password Reset OTP</h3>
      <p style="color: #475569; font-size: 14px;">Hello <strong>${user.firstName}</strong>,</p>
      <p style="color: #475569; font-size: 14px; line-height: 1.6;">You requested a password reset. Enter the 6-digit OTP code below to verify your email identity:</p>
      <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; padding: 18px; text-align: center; border-radius: 14px; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #4f46e5; margin: 24px 0;">
        ${otp}
      </div>
      <p style="color: #94a3b8; font-size: 12px; text-align: center;">This OTP is valid for 10 minutes. If you did not request this password reset, please ignore this email.</p>
    </div>
  `;

  try {
    await sendEmail({
      email: user.email,
      subject: `Your Password Reset OTP Code: ${otp}`,
      html: emailHtml,
    });

    return sendSuccess(res, 200, "6-digit OTP sent to your registered email address.", {
      email: user.email,
    });
  } catch (emailErr) {
    user.passwordResetOTP = undefined;
    user.passwordResetOTPExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return next(new AppError(`Email delivery failed: ${emailErr.message}. Please check SMTP configuration in .env`, 500));
  }
});

/**
 * @desc    Verify 6-digit OTP
 * @route   POST /api/auth/verify-otp
 * @access  Public
 */
const verifyOTP = catchAsync(async (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return next(new AppError("Email address and 6-digit OTP code are required.", 400));
  }

  const hashedOTP = crypto
    .createHash("sha256")
    .update(otp.toString().trim())
    .digest("hex");

  const user = await User.findOne({
    email: email.toLowerCase().trim(),
    passwordResetOTP: hashedOTP,
    passwordResetOTPExpires: { $gt: Date.now() },
  }).select("+passwordResetOTP +passwordResetOTPExpires +isOTPVerified");

  if (!user) {
    return next(new AppError("Invalid or expired OTP code. Please request a new OTP.", 400));
  }

  // Mark OTP verified & generate password reset token for step 3
  user.isOTPVerified = true;
  user.passwordResetOTP = undefined;
  user.passwordResetOTPExpires = undefined;

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  return sendSuccess(res, 200, "OTP verified successfully. You may now set your new password.", {
    resetToken,
    email: user.email,
  });
});

/**
 * @desc    Reset password using verified resetToken
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = catchAsync(async (req, res, next) => {
  const { email, resetToken, newPassword } = req.body;

  if (!email || !resetToken || !newPassword) {
    return next(new AppError("Email, reset token, and new password are required.", 400));
  }

  if (newPassword.length < 8) {
    return next(new AppError("New password must be at least 8 characters long.", 400));
  }

  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken.trim())
    .digest("hex");

  const user = await User.findOne({
    email: email.toLowerCase().trim(),
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
    isOTPVerified: true,
  }).select("+passwordResetToken +passwordResetExpires +isOTPVerified");

  if (!user) {
    return next(new AppError("Invalid or expired password reset session. Please request a new OTP.", 400));
  }

  // Update password & clear security flags
  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.isOTPVerified = false;

  await user.save();

  return sendSuccess(res, 200, "Password updated successfully! Please login with your new password.");
});

/**
 * @desc    Update password for logged in user
 * @route   PATCH /api/auth/update-password
 * @access  Private
 */
const updatePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  // 1) Fetch user with password
  const user = await User.findById(req.user._id).select("+password");

  // 2) Verify current password
  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError("Your current password is incorrect.", 401));
  }

  // 3) Update password
  user.password = newPassword;
  await user.save();

  // 4) Send new JWT
  createSendToken(user, 200, res, "Password updated successfully!");
});

/**
 * @desc    Update user profile details
 * @route   PATCH /api/auth/update-profile
 * @access  Private
 */
const updateProfile = catchAsync(async (req, res) => {
  const allowedFields = ["firstName", "lastName", "phone", "storeName", "storeDescription"];
  const updates = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return sendSuccess(res, 200, "Profile updated successfully.", { user: updatedUser });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  verifyOTP,
  resetPassword,
  updatePassword,
  updateProfile,
};
