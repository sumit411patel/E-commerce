/**
 * @file Category.model.js
 * @description Mongoose schema for the Category collection.
 *
 * Only ADMIN can create, edit, delete, hide, and restore categories.
 * Supports an unlimited two-level hierarchy: Parent → Children.
 *
 * Examples:
 *   Electronics (parent)
 *     └── Mobiles    (child, parent = Electronics._id)
 *     └── Laptops    (child, parent = Electronics._id)
 *
 *   Fashion (parent)
 *     └── Men        (child)
 *     └── Women      (child)
 *
 * Relationships:
 *   - One Category can have one parent Category (optional)
 *   - One Category can have many Products
 */

const mongoose = require("mongoose");
const slugify = require("slugify");

const categorySchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      unique: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [100, "Category name cannot exceed 100 characters"],
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
      // Auto-generated from name in pre-save hook
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      default: "",
    },

    // ── Image (Cloudinary) ────────────────────────────────────────────────────
    image: {
      public_id: {
        type: String,
        default: null, // Used to delete image from Cloudinary
      },
      url: {
        type: String,
        default: null,
      },
    },

    // ── Hierarchy ─────────────────────────────────────────────────────────────
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null, // null = top-level category (e.g., Electronics)
    },

    // ── Visibility ────────────────────────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: true, // Admin can hide/restore categories
      index: true,
    },

    // ── Display Order ─────────────────────────────────────────────────────────
    sortOrder: {
      type: Number,
      default: 0, // Lower number = displayed first in listings
    },

    // ── Stats (maintained via aggregation hooks) ──────────────────────────────
    productCount: {
      type: Number,
      default: 0, // Denormalized count for fast display — updated by product hooks
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
categorySchema.index({ parent: 1, isActive: 1 });

// ─── Virtual: Children (populated on demand) ─────────────────────────────────
categorySchema.virtual("children", {
  ref: "Category",
  localField: "_id",
  foreignField: "parent",
});

// ─── Pre-Save Hook: Auto-generate Slug ───────────────────────────────────────
// Slug is automatically created from name (e.g., "Mobile Phones" → "mobile-phones")
// On update, slug is regenerated if name changes
categorySchema.pre("save", function () {
  if (this.isModified("name") || !this.slug) {
    this.slug = slugify(this.name, {
      lower: true,
      strict: true,     // Remove special characters
      trim: true,
    });
  }
});

// ─── Pre-findOneAndUpdate Hook: Regenerate Slug on Name Update ────────────────
categorySchema.pre("findOneAndUpdate", function () {
  const update = this.getUpdate();
  if (update.name || (update.$set && update.$set.name)) {
    const name = update.name || update.$set.name;
    const slug = slugify(name, { lower: true, strict: true, trim: true });
    this.setUpdate({ ...update, slug });
  }
});

const Category = mongoose.model("Category", categorySchema);

module.exports = Category;
