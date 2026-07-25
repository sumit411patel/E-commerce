/**
 * @file City.model.js
 * @description Mongoose schema for Cities managed by Admin with State ForeignKey.
 */

const mongoose = require("mongoose");

const citySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "City name is required"],
      trim: true,
    },
    state: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "State",
      required: [true, "State reference is required"],
      index: true,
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

citySchema.index({ state: 1, name: 1 }, { unique: true });

const City = mongoose.model("City", citySchema);

module.exports = City;
