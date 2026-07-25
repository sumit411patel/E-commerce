/**
 * @file response.util.js
 * @description Standardized API response helpers.
 * Every controller should use these helpers for consistent JSON output.
 *
 * Success shape:  { success: true,  message, data, pagination? }
 * Error shape:    { success: false, message, errors? }
 */

/**
 * Send a successful JSON response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {number} statusCode - HTTP status code (default: 200)
 * @param {string} message - Human-readable success message
 * @param {*} data - Response payload
 * @param {object|null} pagination - Optional pagination metadata
 */
const sendSuccess = (res, statusCode = 200, message = "Success", data = null, pagination = null) => {
  const response = { success: true, message };

  if (data !== null) response.data = data;
  if (pagination) response.pagination = pagination;

  return res.status(statusCode).json(response);
};

/**
 * Send an error JSON response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {number} statusCode - HTTP status code (default: 500)
 * @param {string} message - Human-readable error message
 * @param {Array|null} errors - Optional array of validation errors
 */
const sendError = (res, statusCode = 500, message = "Internal Server Error", errors = null) => {
  const response = { success: false, message };

  if (errors) response.errors = errors;

  return res.status(statusCode).json(response);
};

/**
 * Build a pagination metadata object from query parameters and total count.
 *
 * @param {number} page - Current page (1-indexed)
 * @param {number} limit - Items per page
 * @param {number} total - Total document count
 * @returns {object} Pagination metadata
 */
const getPagination = (page, limit, total) => {
  const totalPages = Math.ceil(total / limit);
  return {
    currentPage: page,
    totalPages,
    totalItems: total,
    itemsPerPage: limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

module.exports = { sendSuccess, sendError, getPagination };
