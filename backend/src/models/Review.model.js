/**
 * @file Review.model.js
 * @description Mongoose schema for product reviews.
 *
 * Rules:
 *   - Only verified customers can leave reviews (must have purchased the product)
 *   - One review per customer per product (enforced by compound unique index)
 *   - Rating must be 1–5
 *   - Admin can delete any review
 *   - Customers can edit or delete their own reviews
 *
 * After every save/update/delete, a static method recalculates the product's
 * average rating and review count directly on the Product document.
 */

const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    // ── References ────────────────────────────────────────────────────────────
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
      index: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },

    // ── Content ───────────────────────────────────────────────────────────────
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
    },

    title: {
      type: String,
      trim: true,
      maxlength: [150, "Review title cannot exceed 150 characters"],
      default: "",
    },

    comment: {
      type: String,
      required: [true, "Review comment is required"],
      trim: true,
      minlength: [10, "Comment must be at least 10 characters"],
      maxlength: [2000, "Comment cannot exceed 2000 characters"],
    },

    // ── Images (optional) ─────────────────────────────────────────────────────
    images: [
      {
        public_id: { type: String },
        url: { type: String },
        _id: false,
      },
    ],

    // ── Verification ──────────────────────────────────────────────────────────
    isVerifiedPurchase: {
      type: Boolean,
      default: false, // Set to true if the user has an order containing this product
    },

    // ── Moderation ────────────────────────────────────────────────────────────
    isApproved: {
      type: Boolean,
      default: true, // Auto-approve; admin can flag/remove if needed
    },

    // ── Helpful Votes ─────────────────────────────────────────────────────────
    helpfulVotes: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
// Compound unique index: one review per user per product
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
reviewSchema.index({ product: 1, rating: 1 });

// ─── Static Method: Recalculate Product Rating ────────────────────────────────
/**
 * After any review change (create/update/delete), recalculate and update
 * the averageRating and reviewCount fields on the associated Product.
 * Called in post-save and post-remove hooks below.
 *
 * @param {mongoose.Types.ObjectId} productId - The product to recalculate
 */
reviewSchema.statics.recalculateProductRating = async function (productId) {
  const stats = await this.aggregate([
    {
      $match: {
        product: productId,
        isApproved: true, // Only count approved reviews
      },
    },
    {
      $group: {
        _id: "$product",
        averageRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const Product = mongoose.model("Product");

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      averageRating: Math.round(stats[0].averageRating * 10) / 10,
      reviewCount: stats[0].reviewCount,
    });
  } else {
    // No reviews left — reset to zero
    await Product.findByIdAndUpdate(productId, {
      averageRating: 0,
      reviewCount: 0,
    });
  }
};

// ─── Post-Save Hook: Trigger Rating Recalculation ────────────────────────────
reviewSchema.post("save", async function () {
  await this.constructor.recalculateProductRating(this.product);
});

// ─── Post-Delete Hook: Trigger Rating Recalculation ──────────────────────────
reviewSchema.post("findOneAndDelete", async function (doc) {
  if (doc) {
    await doc.constructor.recalculateProductRating(doc.product);
  }
});

// ─── Post-Update Hook: Trigger Rating Recalculation on Rating Change ──────────
reviewSchema.post("findOneAndUpdate", async function (doc) {
  if (doc) {
    await mongoose.model("Review").recalculateProductRating(doc.product);
  }
});

const Review = mongoose.model("Review", reviewSchema);

module.exports = Review;
