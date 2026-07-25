/**
 * @file address.controller.js
 * @description Controllers for Customer Address Management.
 */

const Address = require("../models/Address.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");

/**
 * @desc    Get all addresses for logged in user
 * @route   GET /api/addresses
 * @access  Private (Customer)
 */
const getAddresses = catchAsync(async (req, res, next) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  return sendSuccess(res, 200, "Addresses fetched successfully.", { addresses });
});

/**
 * @desc    Get single address by ID
 * @route   GET /api/addresses/:id
 * @access  Private (Customer)
 */
const getAddressById = catchAsync(async (req, res, next) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) {
    return next(new AppError("Address not found.", 404));
  }
  return sendSuccess(res, 200, "Address details fetched.", { address });
});

/**
 * @desc    Add new delivery address
 * @route   POST /api/addresses
 * @access  Private (Customer)
 */
const addAddress = catchAsync(async (req, res, next) => {
  const { label, fullName, phone, addressLine1, addressLine2, city, state, pincode, country, isDefault } = req.body;

  // Check maximum 3 addresses limit per user
  const count = await Address.countDocuments({ user: req.user._id });
  if (count >= 3) {
    return next(new AppError("You can add a maximum of 3 delivery addresses.", 400));
  }

  const shouldBeDefault = count === 0 ? true : isDefault || false;

  const address = await Address.create({
    user: req.user._id,
    label: label || "Home",
    fullName,
    phone,
    addressLine1,
    addressLine2: addressLine2 || "",
    city,
    state,
    pincode,
    country: country || "India",
    isDefault: shouldBeDefault,
  });

  return sendSuccess(res, 201, "Address added successfully.", { address });
});

/**
 * @desc    Update delivery address
 * @route   PUT /api/addresses/:id
 * @access  Private (Customer)
 */
const updateAddress = catchAsync(async (req, res, next) => {
  let address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) {
    return next(new AppError("Address not found.", 404));
  }

  const allowedFields = ["label", "fullName", "phone", "addressLine1", "addressLine2", "city", "state", "pincode", "country", "isDefault"];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      address[field] = req.body[field];
    }
  });

  await address.save();

  return sendSuccess(res, 200, "Address updated successfully.", { address });
});

/**
 * @desc    Delete address
 * @route   DELETE /api/addresses/:id
 * @access  Private (Customer)
 */
const deleteAddress = catchAsync(async (req, res, next) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) {
    return next(new AppError("Address not found.", 404));
  }

  // If deleted address was default, set another address as default
  if (address.isDefault) {
    const nextAddr = await Address.findOne({ user: req.user._id });
    if (nextAddr) {
      nextAddr.isDefault = true;
      await nextAddr.save();
    }
  }

  return sendSuccess(res, 200, "Address deleted successfully.");
});

/**
 * @desc    Set default delivery address
 * @route   PATCH /api/addresses/:id/set-default
 * @access  Private (Customer)
 */
const setDefaultAddress = catchAsync(async (req, res, next) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) {
    return next(new AppError("Address not found.", 404));
  }

  address.isDefault = true;
  await address.save(); // Pre-save hook will automatically un-set all other defaults

  return sendSuccess(res, 200, "Default address updated.", { address });
});

module.exports = {
  getAddresses,
  getAddressById,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
