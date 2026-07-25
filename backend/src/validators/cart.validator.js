/**
 * @file cart.validator.js
 * @description Express Validator schemas for Cart and Wishlist operations.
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

const addToCartValidation = [
  body("productId")
    .notEmpty()
    .withMessage("Product ID is required")
    .isMongoId()
    .withMessage("Invalid product ID format"),

  body("quantity")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Quantity must be an integer between 1 and 100"),

  validate,
];

const updateCartQuantityValidation = [
  body("quantity")
    .notEmpty()
    .withMessage("Quantity is required")
    .isInt({ min: 1, max: 100 })
    .withMessage("Quantity must be an integer between 1 and 100"),

  validate,
];

module.exports = {
  addToCartValidation,
  updateCartQuantityValidation,
};
