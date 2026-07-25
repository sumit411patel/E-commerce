/**
 * @file user.controller.js
 * @description Controllers for Admin User & Sales Person Management.
 */

const User = require("../models/User.model");
const Product = require("../models/Product.model");
const Cart = require("../models/Cart.model");
const Wishlist = require("../models/Wishlist.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess, getPagination } = require("../utils/response.util");

/**
 * @desc    Get all users with search, role filtering & pagination
 * @route   GET /api/users
 * @access  Private (Admin only)
 */
const getAllUsers = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const { role, isActive, search } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === "true";

  if (search) {
    filter.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { storeName: { $regex: search, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const pagination = getPagination(page, limit, total);
  return sendSuccess(res, 200, "Users fetched successfully.", { users }, pagination);
});

/**
 * @desc    Get single user details by ID
 * @route   GET /api/users/:id
 * @access  Private (Admin only)
 */
const getUserById = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError("User not found.", 404));
  }
  return sendSuccess(res, 200, "User details fetched successfully.", { user });
});

/**
 * @desc    Admin: Create new Sales Person (Vendor) directly
 * @route   POST /api/users/salesperson
 * @access  Private (Admin only)
 */
const addSalesperson = catchAsync(async (req, res, next) => {
  const { firstName, lastName, email, password, phone, storeName, storeDescription } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError("An account with this email address already exists.", 400));
  }

  const salesperson = await User.create({
    firstName,
    lastName,
    email,
    password,
    phone,
    role: "salesperson",
    storeName,
    storeDescription,
    isVerified: true,
  });

  return sendSuccess(res, 201, "Salesperson account created successfully.", { user: salesperson });
});

/**
 * @desc    Admin: Edit User details
 * @route   PUT /api/users/:id
 * @access  Private (Admin only)
 */
const updateUser = catchAsync(async (req, res, next) => {
  const allowedFields = ["firstName", "lastName", "email", "phone", "role", "storeName", "storeDescription", "isActive"];
  const updates = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const updatedUser = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!updatedUser) {
    return next(new AppError("User not found.", 404));
  }

  return sendSuccess(res, 200, "User updated successfully.", { user: updatedUser });
});

/**
 * @desc    Admin: Delete user
 * @route   DELETE /api/users/:id
 * @access  Private (Admin only)
 */
const deleteUser = catchAsync(async (req, res, next) => {
  // Prevent admin from deleting themselves
  if (req.params.id === req.user._id.toString()) {
    return next(new AppError("You cannot delete your own admin account.", 400));
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return next(new AppError("User not found.", 404));
  }

  // Clean up user's cart and wishlist if customer
  await Promise.all([
    Cart.deleteOne({ user: req.params.id }),
    Wishlist.deleteOne({ user: req.params.id }),
  ]);

  return sendSuccess(res, 200, "User deleted successfully.");
});

/**
 * @desc    Admin: Toggle user block/unblock status (isActive)
 * @route   PATCH /api/users/:id/toggle-block
 * @access  Private (Admin only)
 */
const toggleUserBlockStatus = catchAsync(async (req, res, next) => {
  if (req.params.id === req.user._id.toString()) {
    return next(new AppError("You cannot block your own admin account.", 400));
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError("User not found.", 404));
  }

  user.isActive = !user.isActive;
  await user.save();

  // If salesperson (vendor) is blocked, automatically hide all their products
  if (user.role === "salesperson") {
    if (!user.isActive) {
      await Product.updateMany({ seller: user._id }, { status: "hidden" });
    } else {
      await Product.updateMany({ seller: user._id, status: "hidden" }, { status: "approved" });
    }
  }

  const statusMsg = user.isActive ? "unblocked" : "blocked";
  return sendSuccess(res, 200, `User has been ${statusMsg} successfully.`, { user });
});

/**
 * @desc    Admin: Change User Role (Admin, Salesperson, Customer)
 * @route   PATCH /api/users/:id/role
 * @access  Private (Admin only)
 */
const changeUserRole = catchAsync(async (req, res, next) => {
  const { role } = req.body;

  if (!["admin", "salesperson", "customer"].includes(role)) {
    return next(new AppError("Invalid role. Role must be admin, salesperson, or customer.", 400));
  }

  if (req.params.id === req.user._id.toString()) {
    return next(new AppError("You cannot change your own role.", 400));
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  );

  if (!user) {
    return next(new AppError("User not found.", 404));
  }

  return sendSuccess(res, 200, `User role changed to ${role} successfully.`, { user });
});

module.exports = {
  getAllUsers,
  getUserById,
  addSalesperson,
  updateUser,
  deleteUser,
  toggleUserBlockStatus,
  changeUserRole,
};
