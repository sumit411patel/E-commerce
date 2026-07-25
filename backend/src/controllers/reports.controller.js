/**
 * @file reports.controller.js
 * @description Controllers for Advanced Sales Reports, Revenue Charts, Top Products, and Category Share Analytics.
 */

const Order = require("../models/Order.model");
const Product = require("../models/Product.model");
const Category = require("../models/Category.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");

/**
 * @desc    Get Monthly Revenue Chart Data (Past 6 months)
 * @route   GET /api/reports/monthly-revenue
 * @access  Private (Admin only)
 */
const getMonthlyRevenueReport = catchAsync(async (req, res) => {
  const selectedYear = parseInt(req.query.year, 10) || new Date().getFullYear();

  const startDate = new Date(Date.UTC(selectedYear, 0, 1, 0, 0, 0));
  const endDate = new Date(Date.UTC(selectedYear + 1, 0, 1, 0, 0, 0));

  // Match ONLY paid non-cancelled orders for selected year (excluding pending orders)
  const monthlySalesAggregation = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lt: endDate },
        "payment.status": "paid",
        status: { $ne: "cancelled" },
      },
    },
    {
      $group: {
        _id: { month: { $month: "$createdAt" } },
        revenue: { $sum: "$grandTotal" },
        orderCount: { $sum: 1 },
      },
    },
  ]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const salesMap = {};
  monthlySalesAggregation.forEach((item) => {
    salesMap[item._id.month] = {
      revenue: item.revenue,
      orderCount: item.orderCount,
    };
  });

  const monthlySales = monthNames.map((name, index) => {
    const monthNum = index + 1;
    const data = salesMap[monthNum] || { revenue: 0, orderCount: 0 };
    return {
      month: name,
      monthNumber: monthNum,
      label: `${name} ${selectedYear}`,
      revenue: data.revenue,
      orderCount: data.orderCount,
    };
  });

  // Distinct years with paid orders
  const distinctYearsAgg = await Order.aggregate([
    {
      $match: {
        "payment.status": "paid",
        status: { $ne: "cancelled" },
      },
    },
    {
      $group: {
        _id: { $year: "$createdAt" },
        count: { $sum: 1 },
      },
    },
  ]);

  const yearsWithData = new Set(distinctYearsAgg.map((y) => y._id));

  const currentYear = new Date().getFullYear();
  const availableYears = [];
  for (let y = currentYear; y >= currentYear - 4; y--) {
    availableYears.push({
      year: y,
      hasData: yearsWithData.has(y),
    });
  }

  return sendSuccess(res, 200, "Monthly revenue report generated.", {
    selectedYear,
    availableYears,
    monthlySales,
  });
});

/**
 * @desc    Get Top 5 Selling Products Report
 * @route   GET /api/reports/top-products
 * @access  Private (Admin only)
 */
const getTopProductsReport = catchAsync(async (req, res) => {
  const topProducts = await Order.aggregate([
    { $match: { status: { $ne: "cancelled" } } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        productName: { $first: "$items.name" },
        totalQuantitySold: { $sum: "$items.quantity" },
        totalRevenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
      },
    },
    { $sort: { totalQuantitySold: -1 } },
    { $limit: 5 },
  ]);

  return sendSuccess(res, 200, "Top products report generated.", { topProducts });
});

/**
 * @desc    Get Order Status Distribution Report
 * @route   GET /api/reports/order-status-distribution
 * @access  Private (Admin only)
 */
const getOrderStatusReport = catchAsync(async (req, res) => {
  const distribution = await Order.aggregate([
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalValue: { $sum: "$grandTotal" },
      },
    },
  ]);

  return sendSuccess(res, 200, "Order status distribution generated.", { distribution });
});

module.exports = {
  getMonthlyRevenueReport,
  getTopProductsReport,
  getOrderStatusReport,
};
