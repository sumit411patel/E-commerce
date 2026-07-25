/**
 * @file Order.model.js
 * @description Mongoose schema for the Order collection.
 *
 * Each order belongs to one Customer and contains multiple OrderItems.
 * In a multi-vendor system, a single order can contain products from
 * MULTIPLE sellers. This is handled by embedding seller ref on each item
 * so the backend can filter order items by seller.
 *
 * Order Status Lifecycle:
 *   pending → confirmed → packed → shipped → delivered
 *                      ↘ cancelled (from any status before delivered)
 *                               ↘ returned (only after delivered)
 *
 * Payment:
 *   - Razorpay order_id is created before payment
 *   - After successful payment, razorpay_payment_id and signature are stored
 *   - The backend verifies the HMAC signature before creating the order record
 *
 * Seller Access Control (enforced at query level, not schema level):
 *   Sellers query: Order.find({ "items.seller": req.user.id })
 */

const mongoose = require("mongoose");

// ─── Order Item Sub-Schema ────────────────────────────────────────────────────
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Seller reference is required"],
      index: true, // Indexed so sellers can efficiently query their items
    },

    // Snapshot fields — stored at order time to prevent data inconsistency
    // if the product is later edited, deleted, or price changes
    name: {
      type: String,
      required: [true, "Product name snapshot is required"],
    },

    variantName: {
      type: String,
      default: null,
    },

    image: {
      type: String, // Thumbnail URL
      default: null,
    },

    price: {
      type: Number,
      required: [true, "Price at order time is required"],
      min: [0, "Price cannot be negative"],
    },

    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },

    // Individual item status — managed by the seller
    itemStatus: {
      type: String,
      enum: {
        values: ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"],
        message: "Invalid item status",
      },
      default: "pending",
    },
  },
  { _id: true }
);

// ─── Shipping Address Sub-Schema ──────────────────────────────────────────────
// Snapshot of address at order time — not a reference (address can change later)
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String, default: "" },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, required: true, default: "India" },
  },
  { _id: false }
);

// ─── Payment Info Sub-Schema ─────────────────────────────────────────────────
const paymentInfoSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: ["razorpay", "cod", "wallet"],
      default: "razorpay",
    },

    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    // Razorpay fields (populated after successful payment)
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignature: { type: String, select: false, default: null }, // Never expose

    paidAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null },
    refundAmount: { type: Number, default: 0 },
  },
  { _id: false }
);

// ─── Main Order Schema ────────────────────────────────────────────────────────
const orderSchema = new mongoose.Schema(
  {
    // ── Tracking Number ───────────────────────────────────────────────────────
    orderNumber: {
      type: String,
      unique: true,
      // Auto-generated in pre-save hook: "ORD-XXXXXXXX"
    },

    // ── Customer ──────────────────────────────────────────────────────────────
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required"],
      index: true,
    },

    // ── Items ─────────────────────────────────────────────────────────────────
    items: {
      type: [orderItemSchema],
      required: [true, "Order must contain at least one item"],
      validate: {
        validator: function (arr) {
          return arr.length > 0;
        },
        message: "Order must contain at least one item",
      },
    },

    // ── Delivery Address (Snapshot) ───────────────────────────────────────────
    shippingAddress: {
      type: shippingAddressSchema,
      required: [true, "Shipping address is required"],
    },

    // ── Payment ───────────────────────────────────────────────────────────────
    payment: {
      type: paymentInfoSchema,
      default: () => ({}),
    },

    // ── Pricing ───────────────────────────────────────────────────────────────
    subtotal: {
      type: Number,
      required: [true, "Subtotal is required"],
      min: [0, "Subtotal cannot be negative"],
    },

    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    shippingCharge: {
      type: Number,
      default: 0,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    grandTotal: {
      type: Number,
      required: [true, "Grand total is required"],
      min: [0, "Grand total cannot be negative"],
    },

    // ── Overall Order Status ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: {
        values: ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"],
        message: "Invalid order status",
      },
      default: "pending",
      index: true,
    },

    // ── Status Timestamps ─────────────────────────────────────────────────────
    confirmedAt: { type: Date, default: null },
    packedAt:    { type: Date, default: null },
    shippedAt:   { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },

    // ── Cancellation / Return Reason ──────────────────────────────────────────
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, "Cancellation reason cannot exceed 500 characters"],
      default: null,
    },

    returnReason: {
      type: String,
      trim: true,
      maxlength: [500, "Return reason cannot exceed 500 characters"],
      default: null,
    },

    // ── Delivery Tracking ─────────────────────────────────────────────────────
    trackingNumber: {
      type: String,
      trim: true,
      default: null,
    },

    // ── Notes ─────────────────────────────────────────────────────────────────
    customerNotes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ "items.seller": 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "payment.razorpayOrderId": 1 });

// ─── Pre-Save Hook: Generate Order Number ─────────────────────────────────────
orderSchema.pre("save", function () {
  if (!this.orderNumber) {
    // Format: ORD-YYYYMMDD-XXXXXX (e.g., ORD-20260724-A3B2C1)
    const date = new Date();
    const datePart = date.toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.orderNumber = `ORD-${datePart}-${randomPart}`;
  }
});

// ─── Virtual: Item Count ──────────────────────────────────────────────────────
orderSchema.virtual("itemCount").get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

// ─── Virtual: Is Cancellable ─────────────────────────────────────────────────
orderSchema.virtual("isCancellable").get(function () {
  return ["pending", "confirmed"].includes(this.status);
});

// ─── Virtual: Is Returnable ──────────────────────────────────────────────────
orderSchema.virtual("isReturnable").get(function () {
  if (this.status !== "delivered" || !this.deliveredAt) return false;
  // Allow returns within 7 days of delivery
  const daysSinceDelivery = (Date.now() - this.deliveredAt) / (1000 * 60 * 60 * 24);
  return daysSinceDelivery <= 7;
});

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
