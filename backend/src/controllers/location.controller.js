/**
 * @file location.controller.js
 * @description Controllers for State & City CRUD with ForeignKey relationship.
 */

const State = require("../models/State.model");
const City = require("../models/City.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");

/**
 * @desc    Get all states, cities & grouped locations
 * @route   GET /api/locations
 * @access  Public
 */
const getLocations = catchAsync(async (req, res) => {
  const states = await State.find({ isActive: true }).sort({ name: 1 });
  const cities = await City.find({ isActive: true }).populate("state", "name").sort({ name: 1 });

  // Format into grouped object: { "StateName": ["City1", "City2"] }
  const grouped = {};
  states.forEach((st) => {
    grouped[st.name] = [];
  });

  cities.forEach((c) => {
    const stateName = c.state?.name;
    if (stateName) {
      if (!grouped[stateName]) grouped[stateName] = [];
      grouped[stateName].push(c.name);
    }
  });

  return sendSuccess(res, 200, "Locations fetched successfully.", { states, cities, grouped });
});

// ─── STATE CONTROLLERS ────────────────────────────────────────────────────────

const addState = catchAsync(async (req, res, next) => {
  const { name, shippingCharge } = req.body;
  if (!name || !name.trim()) {
    return next(new AppError("State name is required.", 400));
  }

  const existing = await State.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, "i") } });
  if (existing) {
    return next(new AppError(`State '${name.trim()}' already exists.`, 400));
  }

  const chargeNum = shippingCharge !== undefined && shippingCharge !== "" ? Number(shippingCharge) : 0;
  if (isNaN(chargeNum) || chargeNum < 0) {
    return next(new AppError("Shipping charge must be a non-negative number.", 400));
  }

  const stateDoc = await State.create({
    name: name.trim(),
    shippingCharge: chargeNum,
  });
  return sendSuccess(res, 201, "State added successfully.", { state: stateDoc });
});

const updateState = catchAsync(async (req, res, next) => {
  const { name, shippingCharge } = req.body;

  const stateDoc = await State.findById(req.params.id);
  if (!stateDoc) {
    return next(new AppError("State not found.", 404));
  }

  if (name && name.trim()) stateDoc.name = name.trim();

  if (shippingCharge !== undefined && shippingCharge !== null && shippingCharge !== "") {
    const chargeNum = Number(shippingCharge);
    if (isNaN(chargeNum) || chargeNum < 0) {
      return next(new AppError("Shipping charge must be a non-negative number.", 400));
    }
    stateDoc.shippingCharge = chargeNum;
  }

  await stateDoc.save();

  return sendSuccess(res, 200, "State updated successfully.", { state: stateDoc });
});

const deleteState = catchAsync(async (req, res, next) => {
  const stateDoc = await State.findByIdAndDelete(req.params.id);
  if (!stateDoc) {
    return next(new AppError("State not found.", 404));
  }
  // Delete associated cities under this state
  await City.deleteMany({ state: req.params.id });

  return sendSuccess(res, 200, "State and associated cities deleted successfully.");
});

// ─── CITY CONTROLLERS ─────────────────────────────────────────────────────────

const addCity = catchAsync(async (req, res, next) => {
  const { name, state } = req.body;
  if (!name || !name.trim() || !state) {
    return next(new AppError("City name and State reference are required.", 400));
  }

  const stateDoc = await State.findById(state);
  if (!stateDoc) {
    return next(new AppError("Selected State not found.", 404));
  }

  const existing = await City.findOne({
    state,
    name: { $regex: new RegExp(`^${name.trim()}$`, "i") },
  });

  if (existing) {
    return next(new AppError(`City '${name.trim()}' already exists under '${stateDoc.name}'.`, 400));
  }

  const cityDoc = await City.create({
    name: name.trim(),
    state,
  });

  const populated = await City.findById(cityDoc._id).populate("state", "name");

  return sendSuccess(res, 201, "City added successfully.", { city: populated });
});

const updateCity = catchAsync(async (req, res, next) => {
  const { name, state } = req.body;
  const cityDoc = await City.findById(req.params.id);
  if (!cityDoc) {
    return next(new AppError("City not found.", 404));
  }

  if (name && name.trim()) cityDoc.name = name.trim();
  if (state) cityDoc.state = state;

  await cityDoc.save();
  const populated = await City.findById(cityDoc._id).populate("state", "name");

  return sendSuccess(res, 200, "City updated successfully.", { city: populated });
});

const deleteCity = catchAsync(async (req, res, next) => {
  const cityDoc = await City.findByIdAndDelete(req.params.id);
  if (!cityDoc) {
    return next(new AppError("City not found.", 404));
  }
  return sendSuccess(res, 200, "City deleted successfully.");
});

module.exports = {
  getLocations,
  addState,
  updateState,
  deleteState,
  addCity,
  updateCity,
  deleteCity,
};
