/**
 * @file error.middleware.js
 * @description Global error handling middleware.
 *
 * Handles:
 *  - Mongoose CastError (invalid ObjectId)
 *  - Mongoose duplicate key errors (E11000)
 *  - Mongoose ValidationError
 *  - JWT errors (invalid/expired tokens)
 *  - Multer file-size errors
 *  - Custom AppError (operational errors)
 *  - Unknown errors (programmer bugs)
 *
 * In development: full stack trace is returned.
 * In production:  only safe, operational errors are exposed.
 */

const AppError = require("../utils/AppError");

// ─── Error Transformers ───────────────────────────────────────────────────────

/** Handle invalid MongoDB ObjectId (e.g., /products/not-an-id) */
const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}. Please provide a valid ID.`;
  return new AppError(message, 400);
};

/** Handle MongoDB duplicate field error */
const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  const message = `Duplicate value for field '${field}': "${value}". Please use a different value.`;
  return new AppError(message, 400);
};

/** Handle Mongoose schema validation errors */
const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  const message = `Validation failed: ${errors.join(". ")}`;
  return new AppError(message, 400);
};

/** Handle invalid JWT signature */
const handleJWTError = () =>
  new AppError("Invalid token. Please log in again.", 401);

/** Handle expired JWT */
const handleJWTExpiredError = () =>
  new AppError("Your session has expired. Please log in again.", 401);

/** Handle Multer file size errors */
const handleMulterError = (err) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return new AppError("File too large. Maximum size is 5MB.", 400);
  }
  return new AppError(`File upload error: ${err.message}`, 400);
};

// ─── Response Senders ─────────────────────────────────────────────────────────

const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    success: false,
    status: err.status,
    message: err.message,
    stack: err.stack,
    error: err,
  });
};

const sendErrorProd = (err, res) => {
  // Only send details of operational (known) errors to the client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  } else {
    // Log unknown errors server-side but send generic message to client
    console.error("❌ UNEXPECTED ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again later.",
    });
  }
};

// ─── Main Error Handler ───────────────────────────────────────────────────────

/**
 * Global Express error handling middleware.
 * Must be registered LAST in app.js with four parameters.
 */
const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  if (process.env.NODE_ENV === "development") {
    sendErrorDev(err, res);
  } else {
    let error = { ...err, message: err.message, name: err.name };

    if (error.name === "CastError") error = handleCastErrorDB(error);
    if (error.code === 11000) error = handleDuplicateFieldsDB(error);
    if (error.name === "ValidationError") error = handleValidationErrorDB(error);
    if (error.name === "JsonWebTokenError") error = handleJWTError();
    if (error.name === "TokenExpiredError") error = handleJWTExpiredError();
    if (error.name === "MulterError") error = handleMulterError(error);

    sendErrorProd(error, res);
  }
};

/**
 * 404 Not Found middleware.
 * Converts unmatched routes into proper AppErrors.
 */
const notFound = (req, res, next) => {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found.`, 404));
};

module.exports = { errorHandler, notFound };
