/**
 * @file catchAsync.js
 * @description Async error wrapper utility for Express controllers.
 * Eliminates repetitive try-catch blocks in every async route handler.
 * Any thrown error is forwarded to the global error handler via next().
 *
 * Usage:
 *   router.get('/example', catchAsync(async (req, res, next) => {
 *     // no try-catch needed — errors automatically go to next()
 *   }));
 */

/**
 * Wraps an async Express route handler and forwards any errors to next().
 *
 * @param {Function} fn - Async controller function (req, res, next)
 * @returns {Function} Express middleware
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = catchAsync;
