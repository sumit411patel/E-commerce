/**
 * @file review.controller.js
 * @description Controllers for Product Reviews, Ratings, Verified Purchase Verification, and Admin Moderation.
 */

const Review = require("../models/Review.model");
const Product = require("../models/Product.model");
const Order = require("../models/Order.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess, getPagination } = require("../utils/response.util");

/**
 * @desc    Get all reviews for a product
 * @route   GET /api/reviews/product/:productId
 * @access  Public
 */
const getProductReviews = catchAsync(async (req, res, next) => {
  const { productId } = req.params;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const filter = { product: productId, isApproved: true };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("user", "firstName lastName avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  const pagination = getPagination(page, limit, total);
  return sendSuccess(res, 200, "Product reviews fetched successfully.", { reviews }, pagination);
});

/**
 * @desc    Create a product review (Verified purchase check)
 * @route   POST /api/reviews
 * @access  Private (Customer)
 */
const createReview = catchAsync(async (req, res, next) => {
  const { productId, rating, title, comment } = req.body;

  // 1) Verify product exists
  const product = await Product.findById(productId);
  if (!product || product.status !== "approved") {
    return next(new AppError("Product unavailable for review.", 404));
  }

  // 2) Check if user has already reviewed this product (1 review/user/product)
  const existingReview = await Review.findOne({ product: productId, user: req.user._id });
  if (existingReview) {
    return next(new AppError("Review is already given to this product by you.", 400));
  }

  // 3) Verified Purchase Check: Check if user has a completed order containing this product
  const purchasedOrder = await Order.findOne({
    customer: req.user._id,
    "items.product": productId,
    status: { $in: ["delivered", "confirmed", "packed", "shipped"] },
  });

  const isVerifiedPurchase = !!purchasedOrder;

  // 4) Create Review
  const review = await Review.create({
    product: productId,
    user: req.user._id,
    rating: parseInt(rating, 10),
    title: title || "",
    comment: comment.trim(),
    isVerifiedPurchase,
  });

  await review.populate("user", "firstName lastName avatar");

  return sendSuccess(res, 201, "Review posted successfully!", { review });
});

/**
 * @desc    Update customer's own review
 * @route   PUT /api/reviews/:id
 * @access  Private (Customer)
 */
const updateReview = catchAsync(async (req, res, next) => {
  const { rating, title, comment } = req.body;

  const review = await Review.findOne({ _id: req.params.id, user: req.user._id });
  if (!review) {
    return next(new AppError("Review not found or unauthorized.", 404));
  }

  if (rating) review.rating = parseInt(rating, 10);
  if (title !== undefined) review.title = title;
  if (comment) review.comment = comment.trim();

  await review.save();
  await review.populate("user", "firstName lastName avatar");

  return sendSuccess(res, 200, "Review updated successfully.", { review });
});

/**
 * @desc    Delete review (Customer deletes own, Admin deletes any)
 * @route   DELETE /api/reviews/:id
 * @access  Private (Customer, Admin)
 */
const deleteReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return next(new AppError("Review not found.", 404));
  }

  // Ownership or Admin check
  if (req.user.role !== "admin" && review.user.toString() !== req.user._id.toString()) {
    return next(new AppError("Access Denied! You cannot delete this review.", 403));
  }

  const productId = review.product;
  await Review.findByIdAndDelete(req.params.id);

  // Recalculate product rating
  await Review.recalculateProductRating(productId);

  return sendSuccess(res, 200, "Review deleted successfully.");
});

/**
 * @desc    Upvote helpful review
 * @route   PATCH /api/reviews/:id/helpful
 * @access  Private (Customer)
 */
const upvoteReview = catchAsync(async (req, res, next) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { $inc: { helpfulVotes: 1 } },
    { new: true }
  ).populate("user", "firstName lastName avatar");

  if (!review) {
    return next(new AppError("Review not found.", 404));
  }

  return sendSuccess(res, 200, "Vote recorded.", { review });
});

module.exports = {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
  upvoteReview,
};
