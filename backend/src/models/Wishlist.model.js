/**
 * @file Wishlist.model.js
 * @description Mongoose schema for the customer wishlist.
 *
 * One Wishlist per Customer user (1:1 relationship).
 * Products are stored as references — queried with populate() for full details.
 *
 * Operations:
 *   - Add product to wishlist
 *   - Remove product from wishlist
 *   - Move product from wishlist → cart
 *   - Check if a product is already wishlisted
 */

const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema(
  {
    // ── Owner ─────────────────────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true, // One wishlist per user
      index: true,
    },

    // ── Products ──────────────────────────────────────────────────────────────
    products: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        variantName: {
          type: String,
          default: null,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Virtual: Total Wishlist Count ────────────────────────────────────────────
wishlistSchema.virtual("totalItems").get(function () {
  return this.products.length;
});

// ─── Instance Method: Check if product & variant is wishlisted ───────────────
wishlistSchema.methods.hasProduct = function (productId, variantName = null) {
  return this.products.some((item) => {
    const itemProdId = item.product?._id ? item.product._id.toString() : item.product?.toString();
    const targetProdId = productId?._id ? productId._id.toString() : productId?.toString();
    return itemProdId === targetProdId && (item.variantName || null) === (variantName || null);
  });
};

// ─── Instance Method: Add Product & Variant ──────────────────────────────────
wishlistSchema.methods.addProduct = function (productId, variantName = null) {
  if (!this.hasProduct(productId, variantName)) {
    this.products.push({ product: productId, variantName: variantName || null });
    return true; // Added
  }
  return false; // Already exists
};

// ─── Instance Method: Remove Product & Variant ───────────────────────────────
wishlistSchema.methods.removeProduct = function (productId, variantName = null) {
  const before = this.products.length;
  this.products = this.products.filter((item) => {
    const itemProdId = item.product?._id ? item.product._id.toString() : item.product?.toString();
    const targetProdId = productId?._id ? productId._id.toString() : productId?.toString();
    return !(itemProdId === targetProdId && (item.variantName || null) === (variantName || null));
  });
  return this.products.length < before; // Returns true if removed
};

const Wishlist = mongoose.model("Wishlist", wishlistSchema);

module.exports = Wishlist;
