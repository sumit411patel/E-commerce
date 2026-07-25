/**
 * @file analytics.routes.js
 * @description Dashboard & Analytics routes.
 */

const express = require("express");
const router = express.Router();
const {
  getVendorAnalytics,
  getAdminAnalytics,
  getCustomerAnalytics,
} = require("../controllers/analytics.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.use(protect);

router.get("/vendor", restrictTo("salesperson"), getVendorAnalytics);
router.get("/admin", restrictTo("admin"), getAdminAnalytics);
router.get("/customer", restrictTo("customer"), getCustomerAnalytics);

module.exports = router;
