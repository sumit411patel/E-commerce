/**
 * @file reports.routes.js
 * @description Admin Sales & Revenue Reports routes.
 */

const express = require("express");
const router = express.Router();
const {
  getMonthlyRevenueReport,
  getTopProductsReport,
  getOrderStatusReport,
} = require("../controllers/reports.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.use(protect);
router.use(restrictTo("admin"));

router.get("/monthly-revenue", getMonthlyRevenueReport);
router.get("/top-products", getTopProductsReport);
router.get("/order-status-distribution", getOrderStatusReport);

module.exports = router;
