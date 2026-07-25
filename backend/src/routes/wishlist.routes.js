/**
 * @file wishlist.routes.js
 * @description Customer Wishlist REST API routes.
 */

const express = require("express");
const router = express.Router();
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  moveToCart,
} = require("../controllers/wishlist.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.use(protect);
router.use(restrictTo("customer"));

router.route("/")
  .get(getWishlist)
  .post(addToWishlist);

router.delete("/:productId", removeFromWishlist);
router.post("/:productId/move-to-cart", moveToCart);

module.exports = router;
