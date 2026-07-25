/**
 * @file review.routes.js
 * @description Product Review & Rating routes.
 */

const express = require("express");
const router = express.Router();
const {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
  upvoteReview,
} = require("../controllers/review.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");
const { createReviewValidation } = require("../validators/review.validator");

// Public Route
router.get("/product/:productId", getProductReviews);

// Protected Routes
router.use(protect);

router.post("/", restrictTo("customer"), createReviewValidation, createReview);
router.put("/:id", restrictTo("customer"), updateReview);
router.patch("/:id/helpful", restrictTo("customer"), upvoteReview);
router.delete("/:id", restrictTo("customer", "admin"), deleteReview);

module.exports = router;
