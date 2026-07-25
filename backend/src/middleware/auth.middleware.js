/**
 * @file auth.middleware.js
 * @description Authentication & Authorization middlewares for route protection.
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");

/**
 * Protect middleware — Verifies JWT access token, checks user existence and active status.
 * Attaches the authenticated user object to req.user.
 */
const protect = catchAsync(async (req, res, next) => {
  let token;

  // 1) Get token from Authorization header or cookies
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies && req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  if (!token) {
    return next(
      new AppError("You are not logged in! Please log in to access this resource.", 401)
    );
  }

  // 2) Verify token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(new AppError("Your token has expired! Please log in again.", 401));
    }
    return next(new AppError("Invalid token! Please log in again.", 401));
  }

  // 3) Check if user still exists
  const currentUser = await User.findById(decoded.id);
  if (!currentUser) {
    return next(
      new AppError("The user belonging to this token no longer exists.", 401)
    );
  }

  // 4) Check if user is active (not blocked by Admin)
  if (!currentUser.isActive) {
    return next(
      new AppError("Your account has been deactivated/blocked. Please contact support.", 403)
    );
  }

  // 5) Check if user changed password after token was issued
  if (currentUser.changedPasswordAfter(decoded.iat)) {
    return next(
      new AppError("User recently changed password! Please log in again.", 401)
    );
  }

  // Grant access — attach user to request object
  req.user = currentUser;
  next();
});

/**
 * RestrictTo middleware — Role-based Authorization Guard
 * @param {...string} roles - Allowed roles e.g. restrictTo('admin', 'salesperson')
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("You are not authenticated.", 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access Denied! Role '${req.user.role}' is not authorized to perform this action.`,
          403
        )
      );
    }

    next();
  };
};

/**
 * OptionalAuth middleware — Populates req.user if a valid token is sent, but does not throw if unauthenticated.
 */
const optionalAuth = catchAsync(async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies && req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const currentUser = await User.findById(decoded.id);
      if (currentUser && currentUser.isActive) {
        req.user = currentUser;
      }
    } catch {
      // Ignore token errors for optional auth
    }
  }
  next();
});

module.exports = {
  protect,
  restrictTo,
  optionalAuth,
};
