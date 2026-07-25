/**
 * @file Cart.model.js
 * @description Mongoose schema for the shopping cart.
 *
 * One Cart per Customer user (1:1 relationship).
 * Cart is created on first add and persists until checkout (then cleared).
 *
 * Price calculation is done via virtuals and methods — the cart always
 * recalculates from live product prices to prevent stale price issues.
 *
 * Structure:
 *   Cart
 *     └── items[]
 *           ├── product (ref → Product)
 *           ├── quantity
 *           ├── price    (snapshot of product price at time of adding)
 *           └── seller   (ref → User — for multi-vendor order splitting)
 */

const mongoose = require("mongoose");

// ─── Cart Item Sub-Schema ─────────────────────────────────────────────────────
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
    },

    variantName: {
      type: String,
      default: null,
    },

    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
      max: [100, "Quantity cannot exceed 100 per item"],
      default: 1,
    },

    // Snapshot price at the time the item was added to cart
    price: {
      type: Number,
      required: [true, "Price snapshot is required"],
      min: [0, "Price cannot be negative"],
    },

    // Store the seller for each item for multi-vendor order splitting at checkout
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Seller reference is required"],
    },
  },
  { _id: true }
);

// ─── Main Cart Schema ─────────────────────────────────────────────────────────
const cartSchema = new mongoose.Schema(
  {
    // ── Owner ─────────────────────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true, // One cart per user
      index: true,
    },

    // ── Items ─────────────────────────────────────────────────────────────────
    items: {
      type: [cartItemSchema],
      default: [],
    },

    // ── Applied Coupon ─────────────────────────────────────────────────────────
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },

    couponDiscount: {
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

// ─── Virtual: Subtotal ────────────────────────────────────────────────────────
cartSchema.virtual("subtotal").get(function () {
  return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
});

// ─── Virtual: Tax Amount (Removed GST/Taxes per requirement) ────────────────
cartSchema.virtual("tax").get(function () {
  return 0;
});

// ─── Virtual: Shipping ────────────────────────────────────────────────────────
cartSchema.virtual("shipping").get(function () {
  return 0; // State-wise shipping is calculated dynamically at checkout
});

// ─── Virtual: Grand Total ─────────────────────────────────────────────────────
cartSchema.virtual("grandTotal").get(function () {
  return Math.round((this.subtotal - this.couponDiscount) * 100) / 100;
});

// ─── Virtual: Total Item Count ────────────────────────────────────────────────
cartSchema.virtual("totalItems").get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

// ─── Instance Method: Find Item by Product ID & Variant Name ─────────────────
cartSchema.methods.findItem = function (productId, variantName = null) {
  return this.items.find((item) => {
    const itemProdId = item.product?._id ? item.product._id.toString() : item.product?.toString();
    const targetProdId = productId?._id ? productId._id.toString() : productId?.toString();
    return itemProdId === targetProdId && (item.variantName || null) === (variantName || null);
  });
};

// ─── Instance Method: Add or Update Item ─────────────────────────────────────
cartSchema.methods.addItem = function ({ productId, variantName = null, quantity = 1, price, sellerId }) {
  const existingItem = this.findItem(productId, variantName);

  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.price = price;
  } else {
    this.items.push({
      product: productId,
      variantName: variantName || null,
      quantity,
      price,
      seller: sellerId,
    });
  }
};

// ─── Instance Method: Remove Item ────────────────────────────────────────────
cartSchema.methods.removeItem = function (productId, variantName = null) {
  this.items = this.items.filter((item) => {
    const itemProdId = item.product?._id ? item.product._id.toString() : item.product?.toString();
    const targetProdId = productId?._id ? productId._id.toString() : productId?.toString();
    return !(itemProdId === targetProdId && (item.variantName || null) === (variantName || null));
  });
};

// ─── Instance Method: Clear Cart ─────────────────────────────────────────────
cartSchema.methods.clearCart = function () {
  this.items = [];
  this.couponCode = null;
  this.couponDiscount = 0;
};

const Cart = mongoose.model("Cart", cartSchema);

module.exports = Cart;
