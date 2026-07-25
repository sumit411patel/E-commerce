/**
 * @file Location.model.js
 * @description Mongoose schema for Admin-controlled States and Cities location list.
 * Only Admin can add or delete allowed States & Cities.
 */

const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    state: {
      type: String,
      required: [true, "State name is required"],
      trim: true,
    },
    city: {
      type: String,
      required: [true, "City name is required"],
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

locationSchema.index({ state: 1, city: 1 }, { unique: true });

const Location = mongoose.model("Location", locationSchema);

module.exports = Location;
