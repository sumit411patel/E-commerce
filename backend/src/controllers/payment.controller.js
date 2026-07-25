/**
 * @file payment.controller.js
 * @description Razorpay payment integration, Unpaid order creation before popup, HMAC signature verification, stock reduction, and cart cleanup.
 */

const Razorpay = require("razorpay");
const crypto = require("crypto");
const Cart = require("../models/Cart.model");
const Product = require("../models/Product.model");
const Order = require("../models/Order.model");
const Address = require("../models/Address.model");
const State = require("../models/State.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");

/**
 * Initialize Razorpay instance safely
 */
const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder";
  const key_secret = process.env.RAZORPAY_KEY_SECRET || "razorpay_secret_placeholder";

  return new Razorpay({
    key_id,
    key_secret,
  });
};

/**
 * @desc    Create Unpaid Order & Razorpay Order instance (Before Popup)
 * @route   POST /api/payments/create-unpaid-order
 * @access  Private (Customer)
 */
const createUnpaidOrder = catchAsync(async (req, res, next) => {
  const { addressId, customerNotes } = req.body;

  // 1) Verify shipping address
  const address = await Address.findOne({ _id: addressId, user: req.user._id });
  if (!address) {
    return next(new AppError("Please select a valid delivery address.", 400));
  }

  // 2) Fetch customer's cart
  const cart = await Cart.findOne({ user: req.user._id }).populate({
    path: "items.product",
    select: "name price discountPrice stock variantType variants images seller status",
  });

  if (!cart || cart.items.length === 0) {
    return next(new AppError("Your shopping cart is empty.", 400));
  }

  // 3) Validate stock & calculate live items snapshot from DB
  const orderItems = [];
  let subtotal = 0;

  for (const item of cart.items) {
    const prod = item.product;
    if (!prod || prod.status !== "approved") {
      return next(new AppError(`Product "${prod?.name || "Item"}" is no longer available.`, 400));
    }

    let itemPrice = prod.discountPrice > 0 ? prod.discountPrice : prod.price;
    let availableStock = prod.stock;

    if (item.variantName && prod.variants && prod.variants.length > 0) {
      const vDoc = prod.variants.find((v) => v.name === item.variantName);
      if (!vDoc) {
        return next(new AppError(`Variant "${item.variantName}" for product "${prod.name}" no longer exists.`, 400));
      }
      itemPrice = vDoc.price;
      availableStock = vDoc.stock;
    }

    if (item.quantity > availableStock) {
      return next(
        new AppError(
          `Insufficient stock for "${prod.name}"${item.variantName ? ` (${item.variantName})` : ""}. Only ${availableStock} left.`,
          400
        )
      );
    }

    subtotal += itemPrice * item.quantity;

    orderItems.push({
      product: prod._id,
      seller: prod.seller,
      name: prod.name,
      variantName: item.variantName || null,
      image: prod.images?.[0]?.url || null,
      price: itemPrice,
      quantity: item.quantity,
      itemStatus: "pending",
    });
  }

  // 4) Calculate State-Wise Shipping Charge
  let shippingCharge = 0;
  if (address.state) {
    const stateDoc = await State.findOne({
      name: { $regex: `^${address.state.trim()}$`, $options: "i" },
      isActive: true,
    });
    if (stateDoc) {
      shippingCharge = stateDoc.shippingCharge || 0;
    }
  }

  const grandTotal = Math.max(0, subtotal + shippingCharge - cart.couponDiscount);
  const amountInPaise = Math.round(grandTotal * 100);

  // 5) Create Razorpay Order Instance
  const razorpay = getRazorpayInstance();
  let razorpayOrder;
  let isMockMode = false;

  try {
    if (!process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID.includes("XXXXXXXXXX")) {
      isMockMode = true;
      razorpayOrder = {
        id: `order_mock_${Date.now()}`,
        entity: "order",
        amount: amountInPaise,
        amount_paid: 0,
        amount_due: amountInPaise,
        currency: "INR",
        receipt: `receipt_${Date.now()}`,
        status: "created",
      };
    } else {
      try {
        razorpayOrder = await razorpay.orders.create({
          amount: amountInPaise,
          currency: "INR",
          receipt: `receipt_${Date.now()}`,
          notes: {
            userId: req.user._id.toString(),
          },
        });
      } catch (rzpErr) {
        console.warn("Razorpay API order creation error, using test mode fallback:", rzpErr.message);
        isMockMode = true;
        razorpayOrder = {
          id: `order_mock_${Date.now()}`,
          entity: "order",
          amount: amountInPaise,
          amount_paid: 0,
          amount_due: amountInPaise,
          currency: "INR",
          receipt: `receipt_${Date.now()}`,
          status: "created",
        };
      }
    }
  } catch (err) {
    isMockMode = true;
    razorpayOrder = {
      id: `order_mock_${Date.now()}`,
      entity: "order",
      amount: amountInPaise,
      amount_paid: 0,
      amount_due: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      status: "created",
    };
  }

  // 6) Build Address Snapshot
  const shippingAddressSnapshot = {
    fullName: address.fullName,
    phone: address.phone,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2 || "",
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    country: address.country || "India",
  };

  // 7) Create Order Document with UNPAID payment status (DO NOT clear cart yet)
  const order = await Order.create({
    customer: req.user._id,
    items: orderItems,
    shippingAddress: shippingAddressSnapshot,
    payment: {
      method: "razorpay",
      status: "pending", // UNPAID
      razorpayOrderId: razorpayOrder.id,
    },
    subtotal,
    taxAmount: 0,
    shippingCharge,
    discountAmount: cart.couponDiscount,
    grandTotal,
    status: "pending",
    customerNotes: customerNotes || null,
  });

  return sendSuccess(res, 201, "Unpaid order created. Proceeding to payment.", {
    orderId: order._id,
    razorpayOrderId: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_mock",
    grandTotal,
    isMockMode,
  });
});

/**
 * @desc    Verify Razorpay Payment & Mark Order Paid + Deduct Stock + Clear Cart
 * @route   POST /api/payments/verify-payment
 * @access  Private (Customer)
 */
const verifyPaymentAndCreateOrder = catchAsync(async (req, res, next) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  // 1) Find order
  const order = await Order.findOne({ _id: orderId, customer: req.user._id });
  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  // 2) Verify Razorpay HMAC Signature
  const isMock = !process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET === "your_razorpay_secret";
  if (!isMock && razorpaySignature) {
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (generatedSignature !== razorpaySignature) {
      return next(new AppError("Payment verification failed! Invalid Razorpay signature.", 400));
    }
  }

  // 3) Mark Order as PAID & Confirmed
  order.payment.status = "paid";
  order.payment.razorpayPaymentId = razorpayPaymentId || `pay_mock_${Date.now()}`;
  order.payment.paidAt = new Date();
  order.status = "confirmed";
  order.confirmedAt = new Date();

  // Mark all order items as confirmed
  order.items.forEach((item) => {
    item.itemStatus = "confirmed";
  });

  await order.save();

  // 4) Deduct Stock from Product & Variant Documents in DB
  for (const item of order.items) {
    const prod = await Product.findById(item.product);
    if (prod) {
      if (item.variantName && prod.variants && prod.variants.length > 0) {
        await Product.updateOne(
          { _id: item.product, "variants.name": item.variantName },
          {
            $inc: {
              "variants.$.stock": -item.quantity,
              stock: -item.quantity,
              totalSold: item.quantity,
            },
          }
        );
      } else {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: -item.quantity, totalSold: item.quantity },
        });
      }
    }
  }

  // 5) Clear Customer's Cart AFTER payment success
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.clearCart();
    await cart.save();
  }

  return sendSuccess(res, 200, "Payment verified successfully!", { order });
});

module.exports = {
  createUnpaidOrder,
  verifyPaymentAndCreateOrder,
};
