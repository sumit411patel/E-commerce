/**
 * @file category.validator.js
 * @description Express Validator schemas for Category CRUD operations.
 */

const { body, validationResult } = require("express-validator");
const AppError = require("../utils/AppError");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  const formattedErrors = errors.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  const errorMessage = formattedErrors.map((e) => e.message).join(". ");
  return next(new AppError(errorMessage, 400));
};

const categoryValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Category name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Category name must be between 2 and 100 characters"),

  body("description")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description cannot exceed 500 characters"),

  body("parent")
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage("Invalid parent category ID format"),

  body("sortOrder")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Sort order must be a non-negative integer"),

  validate,
];

module.exports = {
  categoryValidation,
};
