/**
 * @file AppError.js
 * @description Custom application error class.
 * Extends the native Error so we can attach HTTP status codes
 * and differentiate operational errors from programmer bugs.
 */

class AppError extends Error {
  /**
   * @param {string} message - Error message returned to the client
   * @param {number} statusCode - HTTP status code (e.g., 400, 401, 403, 404)
   */
  constructor(message, statusCode) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";

    /**
     * isOperational = true means this is a known, expected error
     * (bad input, not found, unauthorized, etc.).
     * Programmer errors (bugs) will NOT have this flag and will
     * be treated differently in the global error handler.
     */
    this.isOperational = true;

    // Capture stack trace, excluding the constructor call itself
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
