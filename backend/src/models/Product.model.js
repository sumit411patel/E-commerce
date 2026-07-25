/**
 * @file Product.model.js
 * @description Mongoose schema for the Product collection.
 *
 * Salesperson (vendor) creates and manages their own products.
 * Admin can manage ALL products.
 *
 * Product visibility states:
 *   - pending   → Newly created, awaiting admin approval
 *   - approved  → Visible to customers
 *   - rejected  → Admin rejected; not visible
 *   - hidden    → Admin hid product from listing
 *
 * Images are stored as Cloudinary objects { public_id, url }.
 * The seller field is a reference to the User model (salesperson role).
 *
 * Relationships:
 *   - Belongs to one Category
 *   - Belongs to one User (seller)
 *   - Has many Reviews (virtual)
 *   - Has many OrderItems (embedded in Order)
 */

const mongoose = require("mongoose");
const slugify = require("slugify");

// ─── Image Sub-Schema ─────────────────────────────────────────────────────────
const imageSchema = new mongoose.Schema(
  {
    public_id: { type: String, required: true }, // Cloudinary public_id for deletion
    url: { type: String, required: true },        // Cloudinary CDN URL
    isPrimary: { type: Boolean, default: false }, // Mark as thumbnail
  },
  { _id: false }
);

// ─── Main Product Schema ──────────────────────────────────────────────────────
const productSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [3, "Product name must be at least 3 characters"],
      maxlength: [200, "Product name cannot exceed 200 characters"],
      index: "text", // Enable text search on name
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },

    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      minlength: [20, "Description must be at least 20 characters"],
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },

    brand: {
      type: String,
      trim: true,
      maxlength: [100, "Brand name cannot exceed 100 characters"],
      default: "",
      index: true,
    },

    sku: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true, // Allows null — not all products have a manual SKU
      maxlength: [50, "SKU cannot exceed 50 characters"],
    },

    // ── Pricing ───────────────────────────────────────────────────────────────
    price: {
      type: Number,
      required: [true, "Product price is required"],
      min: [0, "Price cannot be negative"],
    },

    discountPrice: {
      type: Number,
      default: 0,
      min: [0, "Discount price cannot be negative"],
      validate: {
        validator: function (val) {
          // Discount price must be less than the original price
          return val === 0 || val < this.price;
        },
        message: "Discount price must be less than the original price",
      },
    },

    // ── Variants System (Sizes / Models with separate price & stock) ──────────
    variantType: {
      type: String,
      enum: ["none", "size", "model"],
      default: "none",
    },
    variants: [
      {
        name: { type: String, required: true }, // e.g. "Size M", "256GB"
        price: { type: Number, required: true, min: 0 },
        discountPrice: { type: Number, default: 0, min: 0 },
        stock: { type: Number, required: true, min: 0, default: 0 },
        sku: { type: String, default: "" },
      },
    ],

    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative"],
    },
    lowStockThreshold: {
      type: Number,
      default: 5, // Alert when stock falls below this number
    },

    // ── Classification ────────────────────────────────────────────────────────
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Product category is required"],
      index: true,
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Product seller is required"],
      index: true,
    },

    // ── Physical Attributes ───────────────────────────────────────────────────
    weight: {
      type: Number,
      min: [0, "Weight cannot be negative"],
      default: 0, // In grams
    },

    tags: {
      type: [String],
      default: [],
      validate: {
        validator: function (arr) {
          return arr.length <= 20;
        },
        message: "Cannot have more than 20 tags",
      },
    },

    // ── Images (Cloudinary) ───────────────────────────────────────────────────
    images: {
      type: [imageSchema],
      validate: {
        validator: function (arr) {
          return arr.length <= 10;
        },
        message: "A product cannot have more than 10 images",
      },
      default: [],
    },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: {
        values: ["pending", "approved", "rejected", "hidden"],
        message: "Status must be pending, approved, rejected, or hidden",
      },
      default: "pending", // New products wait for admin approval
      index: true,
    },

    isFeatured: {
      type: Boolean,
      default: false, // Admin can feature/unfeature products
      index: true,
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, "Rejection reason cannot exceed 500 characters"],
      default: null,
    },

    // ── Ratings (Denormalized for performance) ────────────────────────────────
    // These are updated by the Review model's post-save hook
    averageRating: {
      type: Number,
      default: 0,
      min: [0, "Rating cannot be less than 0"],
      max: [5, "Rating cannot be more than 5"],
      set: (val) => Math.round(val * 10) / 10, // Round to 1 decimal place
    },

    reviewCount: {
      type: Number,
      default: 0,
      min: [0, "Review count cannot be negative"],
    },

    // ── Sales Stats (Denormalized for dashboard) ──────────────────────────────
    totalSold: {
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

// ─── Compound Indexes ─────────────────────────────────────────────────────────
productSchema.index({ name: "text", brand: "text", tags: "text" }); // Full-text search
productSchema.index({ category: 1, status: 1 });
productSchema.index({ seller: 1, status: 1 });
productSchema.index({ price: 1 });
productSchema.index({ averageRating: -1 });
productSchema.index({ totalSold: -1 });
productSchema.index({ isFeatured: 1, status: 1 });

// ─── Virtual: Effective Price ─────────────────────────────────────────────────
// Returns discountPrice if set, otherwise the full price
productSchema.virtual("effectivePrice").get(function () {
  return this.discountPrice > 0 ? this.discountPrice : this.price;
});

// ─── Virtual: Discount Percentage ────────────────────────────────────────────
productSchema.virtual("discountPercentage").get(function () {
  if (!this.discountPrice || this.discountPrice <= 0) return 0;
  return Math.round(((this.price - this.discountPrice) / this.price) * 100);
});

// ─── Virtual: In Stock? ───────────────────────────────────────────────────────
productSchema.virtual("inStock").get(function () {
  return this.stock > 0;
});

// ─── Virtual: Low Stock? ─────────────────────────────────────────────────────
productSchema.virtual("isLowStock").get(function () {
  return this.stock > 0 && this.stock <= this.lowStockThreshold;
});

// ─── Virtual: Thumbnail URL ───────────────────────────────────────────────────
productSchema.virtual("thumbnail").get(function () {
  if (!this.images || this.images.length === 0) return null;
  const primary = this.images.find((img) => img.isPrimary);
  return primary ? primary.url : this.images[0].url;
});

// ─── Virtual: Reviews (Populated on demand) ──────────────────────────────────
productSchema.virtual("reviews", {
  ref: "Review",
  localField: "_id",
  foreignField: "product",
});

// ─── Pre-Save Hook: Auto-generate Slug ───────────────────────────────────────
productSchema.pre("save", async function () {
  if (this.isModified("name") || !this.slug) {
    let slug = slugify(this.name, { lower: true, strict: true, trim: true });

    // Ensure slug uniqueness by appending a suffix if needed
    const existingProduct = await mongoose.model("Product").findOne({
      slug,
      _id: { $ne: this._id }, // Exclude the current doc on update
    });

    if (existingProduct) {
      slug = `${slug}-${Date.now()}`;
    }

    this.slug = slug;
  }

  if (!this.sku) {
    // Generate SKU: "PRD-" + first 4 chars of name + timestamp
    const prefix = this.name.replace(/[^a-zA-Z0-9]/g, "").substring(0, 4).toUpperCase();
    this.sku = `PRD-${prefix}-${Date.now().toString(36).toUpperCase()}`;
  }
});

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
