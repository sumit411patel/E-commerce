/**
 * @file User.model.js
 * @description Mongoose schema for the User collection.
 *
 * Three roles exist in this system:
 *   - admin       → Full platform control
 *   - salesperson → Vendor/seller — manages own products & orders
 *   - customer    → Buyer — can browse, purchase, review
 *
 * Security:
 *   - Passwords are NEVER stored in plain text (hashed by bcryptjs in pre-save hook)
 *   - The `password` field is excluded from all query results by default (select: false)
 *   - Password reset uses a hashed token stored server-side (never the raw token)
 *
 * Relationships:
 *   - One user can have many Products (if salesperson)
 *   - One user can have one Cart, one Wishlist
 *   - One user can have many Orders, Reviews, Addresses
 */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const userSchema = new mongoose.Schema(
  {
    // ── Personal Information ──────────────────────────────────────────────────
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
      minlength: [3, "First name must be more than 2 characters"],
      maxlength: [50, "First name cannot exceed 50 characters"],
    },

    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
      minlength: [3, "Last name must be more than 2 characters"],
      maxlength: [50, "Last name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        "Please provide a valid email address",
      ],
    },

    phone: {
      type: String,
      trim: true,
      match: [/^[0-9]{10}$/, "Phone number must be exactly 10 digits"],
      default: null,
    },

    // ── Authentication ────────────────────────────────────────────────────────
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // NEVER return password in queries
    },

    // ── Role & Status ─────────────────────────────────────────────────────────
    role: {
      type: String,
      enum: {
        values: ["admin", "salesperson", "customer"],
        message: "Role must be admin, salesperson, or customer",
      },
      default: "customer",
    },

    isActive: {
      type: Boolean,
      default: true, // Admins can block/unblock users via this field
    },

    isVerified: {
      type: Boolean,
      default: false, // Email verification status
    },

    // ── Profile ───────────────────────────────────────────────────────────────
    avatar: {
      public_id: { type: String, default: null },  // Cloudinary public_id for deletion
      url: { type: String, default: null },         // Cloudinary URL
    },

    // ── Salesperson-Specific Fields ────────────────────────────────────────────
    storeName: {
      type: String,
      trim: true,
      maxlength: [100, "Store name cannot exceed 100 characters"],
      default: null,
    },

    storeDescription: {
      type: String,
      trim: true,
      maxlength: [500, "Store description cannot exceed 500 characters"],
      default: null,
    },

    // ── Password Reset & OTP ──────────────────────────────────────────────────
    passwordResetOTP: {
      type: String,
      select: false,
    },

    passwordResetOTPExpires: {
      type: Date,
      select: false,
    },

    isOTPVerified: {
      type: Boolean,
      default: false,
      select: false,
    },

    passwordResetToken: {
      type: String,
      select: false,
    },

    passwordResetExpires: {
      type: Date,
      select: false,
    },

    passwordChangedAt: {
      type: Date,
      select: false,
    },

    // ── Email Verification ────────────────────────────────────────────────────
    emailVerificationToken: {
      type: String,
      select: false,
    },

    emailVerificationExpires: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true, // Auto-adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
userSchema.index({ role: 1, isActive: 1 });

// ─── Virtual: Full Name ───────────────────────────────────────────────────────
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// ─── Pre-Save Hook: Hash Password ─────────────────────────────────────────────
// Only runs when password is new or modified — prevents re-hashing on every save
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  // Salt rounds = 12 (industry best practice: balances security vs performance)
  this.password = await bcrypt.hash(this.password, 12);

  // Clear passwordChangedAt for new users
  if (!this.isNew) {
    this.passwordChangedAt = Date.now() - 1000; // 1s back to avoid JWT timing issues
  }
});

// ─── Instance Method: Compare Password ───────────────────────────────────────
/**
 * Compares a plain-text password to the stored hash.
 * @param {string} candidatePassword - The password entered by the user
 * @returns {Promise<boolean>} True if passwords match
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// ─── Instance Method: Generate 6-Digit Password Reset OTP ──────────────────────
userSchema.methods.createPasswordResetOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  this.passwordResetOTP = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  this.passwordResetOTPExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  this.isOTPVerified = false;

  return otp;
};

// ─── Instance Method: Generate Password Reset Token ──────────────────────────
/**
 * Generates a secure, one-time password reset token.
 * Stores a SHA-256 hash of the token in the DB (never the raw token).
 * @returns {string} The raw (unhashed) token — sent to user's email
 */
userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Store hashed version in DB
  this.passwordResetToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Token expires in 15 minutes
  this.passwordResetExpires = Date.now() + 15 * 60 * 1000;

  return resetToken; // Return raw token to be sent via email
};

// ─── Instance Method: Was Password Changed After Token Issued? ────────────────
/**
 * Validates if a JWT was issued before a password change.
 * Used in the auth middleware to invalidate old tokens after password reset.
 * @param {number} JWTTimestamp - JWT iat (issued at) timestamp
 * @returns {boolean} True if password changed after token was issued
 */
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// ─── Instance Method: Generate Email Verification Token ──────────────────────
userSchema.methods.createEmailVerificationToken = function () {
  const verifyToken = crypto.randomBytes(32).toString("hex");

  this.emailVerificationToken = crypto
    .createHash("sha256")
    .update(verifyToken)
    .digest("hex");

  // Token expires in 24 hours
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;

  return verifyToken;
};

const User = mongoose.model("User", userSchema);

module.exports = User;
