/**
 * @file order.controller.js
 * @description Controllers for Multi-Vendor Order Management (Customer history, Vendor item status updates, Admin master control).
 */

const Order = require("../models/Order.model");
const Product = require("../models/Product.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess, getPagination } = require("../utils/response.util");

/**
 * @desc    Get logged in customer's orders
 * @route   GET /api/orders/my-orders
 * @access  Private (Customer)
 */
const getMyOrders = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  // Unpaid orders only visible to Admin — Customer sees paid orders only
  const filter = { customer: req.user._id, "payment.status": "paid" };
  if (req.query.status) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("items.seller", "storeName firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  const pagination = getPagination(page, limit, total);
  return sendSuccess(res, 200, "Customer orders fetched successfully.", { orders }, pagination);
});

/**
 * @desc    Get single order details by ID
 * @route   GET /api/orders/:id
 * @access  Private (Customer, Vendor, Admin)
 */
const getOrderById = catchAsync(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate("customer", "firstName lastName email phone")
    .populate("items.seller", "storeName email phone");

  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  // Access Control:
  // Customers can only view their own order
  if (req.user.role === "customer" && order.customer._id.toString() !== req.user._id.toString()) {
    return next(new AppError("Access Denied! You can only view your own orders.", 403));
  }

  // Vendors can only view order if it contains items sold by them
  if (req.user.role === "salesperson") {
    const hasVendorItems = order.items.some(
      (item) => item.seller?._id.toString() === req.user._id.toString() || item.seller.toString() === req.user._id.toString()
    );
    if (!hasVendorItems) {
      return next(new AppError("Access Denied! This order contains no items from your store.", 403));
    }
  }

  return sendSuccess(res, 200, "Order details fetched successfully.", { order });
});

/**
 * @desc    Customer: Cancel Order (Only if pending or confirmed)
 * @route   PATCH /api/orders/:id/cancel
 * @access  Private (Customer)
 */
const cancelMyOrder = catchAsync(async (req, res, next) => {
  const { reason } = req.body;

  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  if (!["pending", "confirmed"].includes(order.status)) {
    return next(new AppError(`Cannot cancel order in '${order.status}' status.`, 400));
  }

  order.status = "cancelled";
  order.cancelledAt = new Date();
  order.cancellationReason = reason || "Cancelled by customer";

  // Mark all items as cancelled
  order.items.forEach((item) => {
    item.itemStatus = "cancelled";
  });

  await order.save();

  // Restore product stock and reduce totalSold in DB
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity, totalSold: -item.quantity },
    });
  }

  return sendSuccess(res, 200, "Order cancelled successfully.", { order });
});

/**
 * @desc    Sales Person (Vendor): Get orders containing THEIR products ONLY
 * @route   GET /api/orders/vendor-orders
 * @access  Private (Salesperson / Vendor)
 */
const getVendorOrders = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  // STRICT VENDOR ISOLATION QUERY: Vendor sees PAID orders containing their items only
  const filter = { "items.seller": req.user._id, "payment.status": "paid" };
  if (req.query.status) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("customer", "firstName lastName email phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  // Filter items in response payload so vendor ONLY sees their own store items
  const sanitizedOrders = orders.map((orderDoc) => {
    const order = orderDoc.toObject();
    order.items = order.items.filter(
      (item) => item.seller.toString() === req.user._id.toString()
    );
    return order;
  });

  const pagination = getPagination(page, limit, total);
  return sendSuccess(res, 200, "Vendor orders fetched successfully.", { orders: sanitizedOrders }, pagination);
});

/**
 * @desc    Sales Person (Vendor): Update Item Status for their items
 * @route   PATCH /api/orders/:orderId/item-status
 * @access  Private (Salesperson / Vendor)
 */
const updateVendorItemStatus = catchAsync(async (req, res, next) => {
  const { orderId } = req.params;
  const { itemId, itemStatus } = req.body;

  const validStatuses = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"];
  if (!validStatuses.includes(itemStatus)) {
    return next(new AppError("Invalid item status.", 400));
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  const item = order.items.id(itemId);
  if (!item) {
    return next(new AppError("Order item not found.", 404));
  }

  // Enforce Vendor Ownership
  if (item.seller.toString() !== req.user._id.toString()) {
    return next(new AppError("Access Denied! You can only update your own items.", 403));
  }

  item.itemStatus = itemStatus;
  await order.save();

  return sendSuccess(res, 200, "Vendor item status updated successfully.", { order });
});

/**
 * @desc    Admin: Get all platform orders with search & status filters
 * @route   GET /api/orders/admin-all
 * @access  Private (Admin only)
 */
const getAllOrdersAdmin = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const { status, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { orderNumber: { $regex: search, $options: "i" } },
      { "shippingAddress.fullName": { $regex: search, $options: "i" } },
      { "shippingAddress.phone": { $regex: search, $options: "i" } },
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("customer", "firstName lastName email phone")
      .populate("items.seller", "storeName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  const pagination = getPagination(page, limit, total);
  return sendSuccess(res, 200, "All platform orders fetched successfully.", { orders }, pagination);
});

/**
 * @desc    Admin: Update overall order status & tracking number
 * @route   PATCH /api/orders/:id/admin-status
 * @access  Private (Admin only)
 */
const updateOrderStatusAdmin = catchAsync(async (req, res, next) => {
  const { status, trackingNumber } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  if (status) {
    order.status = status;
    if (status === "confirmed" && !order.confirmedAt) order.confirmedAt = new Date();
    if (status === "packed" && !order.packedAt) order.packedAt = new Date();
    if (status === "shipped" && !order.shippedAt) order.shippedAt = new Date();
    if (status === "delivered" && !order.deliveredAt) {
      order.deliveredAt = new Date();
      if (order.payment.method === "cod") {
        order.payment.status = "paid";
        order.payment.paidAt = new Date();
      }
    }
  }

  if (trackingNumber !== undefined) {
    order.trackingNumber = trackingNumber;
  }

  await order.save();

  return sendSuccess(res, 200, "Order status updated by admin.", { order });
});

module.exports = {
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getVendorOrders,
  updateVendorItemStatus,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
};
