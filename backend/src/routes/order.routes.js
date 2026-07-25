/**
 * @file order.routes.js
 * @description Order routes (Customer, Vendor, Admin).
 */

const express = require("express");
const router = express.Router();
const {
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getVendorOrders,
  updateVendorItemStatus,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
} = require("../controllers/order.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.use(protect);

// Customer Routes
router.get("/my-orders", restrictTo("customer"), getMyOrders);
router.patch("/:id/cancel", restrictTo("customer"), cancelMyOrder);

// Vendor (Salesperson) Routes
router.get("/vendor-orders", restrictTo("salesperson"), getVendorOrders);
router.patch("/:orderId/item-status", restrictTo("salesperson"), updateVendorItemStatus);

// Admin Routes
router.get("/admin-all", restrictTo("admin"), getAllOrdersAdmin);
router.patch("/:id/admin-status", restrictTo("admin"), updateOrderStatusAdmin);

// Shared View Route
router.get("/:id", getOrderById);

module.exports = router;
