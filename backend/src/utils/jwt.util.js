/**
 * @file jwt.util.js
 * @description Helpers to sign JWTs, set HTTP-Only cookies, and sanitize user objects for API responses.
 */

const jwt = require("jsonwebtoken");

/**
 * Sign a JWT token for a given user ID
 * @param {string} id - User _id
 * @returns {string} Signed JWT string
 */
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

/**
 * Send HTTP-Only Cookie and JSON response with JWT & User payload
 * @param {Object} user - User document
 * @param {number} statusCode - HTTP status code
 * @param {import('express').Response} res - Express response object
 * @param {string} message - Response message
 */
const createSendToken = (user, statusCode, res, message = "Success") => {
  const token = signToken(user._id);

  // Cookie options
  const cookieOptions = {
    expires: new Date(
      Date.now() + (parseInt(process.env.JWT_COOKIE_EXPIRES_IN, 10) || 7) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true, // Prevents XSS cookie theft
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
  };

  res.cookie("jwt", token, cookieOptions);

  // Sanitize user output (remove sensitive/internal fields)
  const sanitizedUser = {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    isVerified: user.isVerified,
    avatar: user.avatar,
    storeName: user.storeName,
    storeDescription: user.storeDescription,
    createdAt: user.createdAt,
  };

  return res.status(statusCode).json({
    success: true,
    message,
    token,
    user: sanitizedUser,
  });
};

module.exports = {
  signToken,
  createSendToken,
};
