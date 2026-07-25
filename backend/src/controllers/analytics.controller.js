/**
 * @file analytics.controller.js
 * @description Controllers for Vendor Dashboard metrics, Admin Control Panel statistics, and Customer metrics.
 */

const mongoose = require("mongoose");
const Order = require("../models/Order.model");
const Product = require("../models/Product.model");
const User = require("../models/User.model");
const Wishlist = require("../models/Wishlist.model");
const Address = require("../models/Address.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");

/**
 * @desc    Get Vendor (Sales Person) Dashboard Analytics
 * @route   GET /api/analytics/vendor
 * @access  Private (Salesperson)
 */
const getVendorAnalytics = catchAsync(async (req, res) => {
  const sellerId = new mongoose.Types.ObjectId(req.user._id);

  // 1) Total products & Stock counts
  const [totalProducts, activeProducts, outOfStockProducts, lowStockProducts] = await Promise.all([
    Product.countDocuments({ seller: sellerId }),
    Product.countDocuments({ seller: sellerId, status: { $ne: "rejected" } }),
    Product.countDocuments({ seller: sellerId, stock: 0 }),
    Product.find({ seller: sellerId, stock: { $gt: 0, $lte: 5 } }).select("name stock price thumbnail images variants variantType"),
  ]);

  // 2) Total Revenue & Items Sold from PAID non-cancelled orders containing vendor's items
  const revenueAggregation = await Order.aggregate([
    { $match: { "items.seller": sellerId, "payment.status": "paid", status: { $ne: "cancelled" } } },
    { $unwind: "$items" },
    { $match: { "items.seller": sellerId } },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        totalItemsSold: { $sum: "$items.quantity" },
      },
    },
  ]);

  const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].totalRevenue : 0;
  const totalItemsSold = revenueAggregation.length > 0 ? revenueAggregation[0].totalItemsSold : 0;

  // 3) Vendor Orders counts & recent 5 PAID orders
  const [totalOrders, pendingOrders, recentOrders] = await Promise.all([
    Order.countDocuments({ "items.seller": sellerId, "payment.status": "paid" }),
    Order.countDocuments({ "items.seller": sellerId, "payment.status": "paid", status: { $in: ["pending", "confirmed", "packed", "shipped"] } }),
    Order.find({ "items.seller": sellerId, "payment.status": "paid" })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("customer", "firstName lastName email phone"),
  ]);

  // Filter items in recent orders payload to vendor's items only
  const sanitizedRecentOrders = recentOrders.map((orderDoc) => {
    const order = orderDoc.toObject();
    order.items = order.items.filter((item) => item.seller.toString() === sellerId.toString());
    return order;
  });

  return sendSuccess(res, 200, "Vendor analytics fetched successfully.", {
    kpis: {
      totalRevenue,
      totalOrders,
      pendingOrders,
      totalProducts,
      activeProducts,
      outOfStockProducts,
      totalItemsSold,
    },
    lowStockProducts,
    recentOrders: sanitizedRecentOrders,
  });
});

/**
 * @desc    Get Admin Control Panel Analytics
 * @route   GET /api/analytics/admin
 * @access  Private (Admin only)
 */
const getAdminAnalytics = catchAsync(async (req, res) => {
  // 1) Total Platform Revenue (Only Paid Non-Cancelled Orders)
  const revenueAggregation = await Order.aggregate([
    { $match: { "payment.status": "paid", status: { $ne: "cancelled" } } },
    { $group: { _id: null, totalRevenue: { $sum: "$grandTotal" } } },
  ]);

  const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].totalRevenue : 0;

  // 2) User counts by Role
  const [totalUsers, totalCustomers, totalVendors, totalAdmins] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: "customer" }),
    User.countDocuments({ role: "salesperson" }),
    User.countDocuments({ role: "admin" }),
  ]);

  // 3) Product & Order Counts
  const [totalProducts, pendingApprovalProducts, totalOrders, unpaidOrders, pendingOrders, deliveredOrders, cancelledOrders] =
    await Promise.all([
      Product.countDocuments({}),
      Product.countDocuments({ status: "pending" }),
      Order.countDocuments({ "payment.status": "paid" }),
      Order.countDocuments({ "payment.status": "pending" }),
      Order.countDocuments({ "payment.status": "paid", status: { $in: ["pending", "confirmed", "packed", "shipped"] } }),
      Order.countDocuments({ "payment.status": "paid", status: "delivered" }),
      Order.countDocuments({ status: "cancelled" }),
    ]);

  // 4) Recent Platform Orders (Paid orders only)
  const recentOrders = await Order.find({ "payment.status": "paid" })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("customer", "firstName lastName email");

  // 5) Pending Product Approvals
  const pendingProductsList = await Product.find({ status: "pending" })
    .limit(5)
    .populate("seller", "storeName firstName lastName");

  return sendSuccess(res, 200, "Admin analytics fetched successfully.", {
    kpis: {
      totalRevenue,
      totalUsers,
      totalCustomers,
      totalVendors,
      totalAdmins,
      totalProducts,
      pendingApprovalProducts,
      totalOrders,
      unpaidOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
    },
    recentOrders,
    pendingProductsList,
  });
});

/**
 * @desc    Get Customer Dashboard Analytics
 * @route   GET /api/analytics/customer
 * @access  Private (Customer)
 */
const getCustomerAnalytics = catchAsync(async (req, res) => {
  const userId = req.user._id;

  const [totalOrders, wishlistDoc, defaultAddress, recentOrders] = await Promise.all([
    Order.countDocuments({ customer: userId, "payment.status": "paid" }),
    Wishlist.findOne({ user: userId }),
    Address.findOne({ user: userId, isDefault: true }),
    Order.find({ customer: userId, "payment.status": "paid" }).sort({ createdAt: -1 }).limit(5),
  ]);

  return sendSuccess(res, 200, "Customer analytics fetched successfully.", {
    kpis: {
      totalOrders,
      wishlistCount: wishlistDoc?.products?.length || 0,
      hasDefaultAddress: !!defaultAddress,
    },
    defaultAddress,
    recentOrders,
  });
});

module.exports = {
  getVendorAnalytics,
  getAdminAnalytics,
  getCustomerAnalytics,
};
