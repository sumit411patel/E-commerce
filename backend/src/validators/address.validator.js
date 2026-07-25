/**
 * @file address.validator.js
 * @description Express Validator rules for Address CRUD.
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

const addressValidation = [
  body("fullName")
    .trim()
    .notEmpty()
    .withMessage("Full name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Full name must be between 2 and 100 characters"),

  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Phone number is required")
    .matches(/^\+?[\d\s\-()]{7,20}$/)
    .withMessage("Please provide a valid phone number"),

  body("addressLine1")
    .trim()
    .notEmpty()
    .withMessage("Address line 1 is required")
    .isLength({ max: 200 })
    .withMessage("Address line 1 cannot exceed 200 characters"),

  body("city")
    .trim()
    .notEmpty()
    .withMessage("City is required")
    .isLength({ max: 100 })
    .withMessage("City cannot exceed 100 characters"),

  body("state")
    .trim()
    .notEmpty()
    .withMessage("State is required")
    .isLength({ max: 100 })
    .withMessage("State cannot exceed 100 characters"),

  body("pincode")
    .trim()
    .notEmpty()
    .withMessage("Pincode/ZIP is required")
    .matches(/^[A-Z0-9\s\-]{3,10}$/i)
    .withMessage("Please provide a valid pincode"),

  validate,
];

module.exports = {
  addressValidation,
};
