/**
 * @file cart.routes.js
 * @description Customer Shopping Cart REST API routes.
 */

const express = require("express");
const router = express.Router();
const {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeFromCart,
  clearCart,
} = require("../controllers/cart.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");
const { addToCartValidation, updateCartQuantityValidation } = require("../validators/cart.validator");

router.use(protect);
router.use(restrictTo("customer"));

router.route("/")
  .get(getCart)
  .post(addToCartValidation, addToCart)
  .delete(clearCart);

router.route("/items/:productId")
  .patch(updateCartQuantityValidation, updateCartItemQuantity)
  .delete(removeFromCart);

module.exports = router;
