/**
 * @file Address.model.js
 * @description Mongoose schema for customer shipping/billing addresses.
 *
 * Each address belongs to one user (customer).
 * A user can have multiple addresses but only one can be the default.
 *
 * Used during checkout to select the delivery address.
 */

const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
  {
    // ── Owner ─────────────────────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },

    // ── Address Details ───────────────────────────────────────────────────────
    label: {
      type: String,
      trim: true,
      maxlength: [50, "Label cannot exceed 50 characters"],
      default: "Home", // e.g., "Home", "Work", "Other"
    },

    fullName: {
      type: String,
      required: [true, "Full name is required for delivery"],
      trim: true,
      maxlength: [100, "Full name cannot exceed 100 characters"],
    },

    phone: {
      type: String,
      required: [true, "Phone number is required for delivery"],
      trim: true,
      match: [/^[0-9]{10}$/, "Phone number must be exactly 10 digits"],
    },

    addressLine1: {
      type: String,
      required: [true, "Address line 1 is required"],
      trim: true,
      minlength: [30, "Address line 1 must be at least 30 characters long"],
      maxlength: [200, "Address line 1 cannot exceed 200 characters"],
    },

    addressLine2: {
      type: String,
      trim: true,
      maxlength: [200, "Address line 2 cannot exceed 200 characters"],
      default: "",
    },

    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
      maxlength: [100, "City cannot exceed 100 characters"],
    },

    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
      maxlength: [100, "State cannot exceed 100 characters"],
    },

    pincode: {
      type: String,
      required: [true, "Pincode is required"],
      trim: true,
      match: [/^[0-9]{6}$/, "Pincode must be exactly 6 digits"],
    },

    country: {
      type: String,
      required: [true, "Country is required"],
      trim: true,
      maxlength: [100, "Country cannot exceed 100 characters"],
      default: "India",
    },

    // ── Default Flag ──────────────────────────────────────────────────────────
    isDefault: {
      type: Boolean,
      default: false,
      // Pre-save hook ensures only ONE address per user is default at a time
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
addressSchema.index({ user: 1, isDefault: 1 });

// ─── Pre-Save Hook: Enforce Single Default Address Per User ──────────────────
// When a new address is saved as default, all other addresses for that user
// are automatically un-defaulted.
addressSchema.pre("save", async function () {
  if (this.isModified("isDefault") && this.isDefault) {
    await mongoose.model("Address").updateMany(
      {
        user: this.user,
        _id: { $ne: this._id }, // Exclude the current address
      },
      { isDefault: false }
    );
  }
});

const Address = mongoose.model("Address", addressSchema);

module.exports = Address;
