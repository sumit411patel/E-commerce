/**
 * @file payment.routes.js
 * @description Payment and Order Placement routes.
 */

const express = require("express");
const router = express.Router();
const {
  createUnpaidOrder,
  verifyPaymentAndCreateOrder,
} = require("../controllers/payment.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.use(protect);
router.use(restrictTo("customer"));

router.post("/create-unpaid-order", createUnpaidOrder);
router.post("/create-razorpay-order", createUnpaidOrder); // Alias
router.post("/verify-payment", verifyPaymentAndCreateOrder);
router.post("/verify-and-create-order", verifyPaymentAndCreateOrder); // Alias

module.exports = router;
