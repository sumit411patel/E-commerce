/**
 * @file State.model.js
 * @description Mongoose schema for States managed by Admin.
 */

const mongoose = require("mongoose");

const stateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "State name is required"],
      trim: true,
      unique: true,
    },
    shippingCharge: {
      type: Number,
      default: 0,
      min: [0, "Shipping charge cannot be negative"],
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

const State = mongoose.model("State", stateSchema);

module.exports = State;
