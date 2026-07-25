/**
 * @file cart.controller.js
 * @description Controller operations for customer Shopping Cart & Backend Price Breakdown.
 */

const Cart = require("../models/Cart.model");
const Product = require("../models/Product.model");
const State = require("../models/State.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");

/**
 * Helper to populate cart items with live product & variant prices from DB
 */
const populateCart = async (userId, shippingState = null) => {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    select: "name price discountPrice stock variantType variants images status category brand seller",
    populate: { path: "seller category", select: "storeName name" },
  });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  // Update item prices to live product/variant prices
  let modified = false;
  cart.items = cart.items.filter((item) => {
    if (!item.product || item.product.status !== "approved") {
      modified = true;
      return false; // Remove deleted or unapproved items
    }

    let livePrice = (item.product.discountPrice > 0 && item.product.discountPrice < item.product.price)
      ? item.product.discountPrice
      : item.product.price;

    if (item.variantName && item.product.variants && item.product.variants.length > 0) {
      const matchVar = item.product.variants.find((v) => v.name === item.variantName);
      if (matchVar) {
        livePrice = (matchVar.discountPrice > 0 && matchVar.discountPrice < matchVar.price)
          ? matchVar.discountPrice
          : matchVar.price;
      }
    }

    if (item.price !== livePrice) {
      item.price = livePrice;
      modified = true;
    }
    return true;
  });

  if (modified) {
    await cart.save();
  }

  // Calculate State-Wise Shipping Charge
  let shippingCharge = 0;
  if (shippingState) {
    const stateDoc = await State.findOne({
      name: { $regex: `^${shippingState.trim()}$`, $options: "i" },
      isActive: true,
    });
    if (stateDoc) {
      shippingCharge = stateDoc.shippingCharge || 0;
    }
  }

  return { cart, shippingCharge };
};

/**
 * @desc    Get current user's cart with calculated totals
 * @route   GET /api/cart
 * @access  Private (Customer)
 */
const getCart = catchAsync(async (req, res) => {
  const shippingState = req.query.state || null;
  const { cart, shippingCharge } = await populateCart(req.user._id, shippingState);

  const subtotal = cart.subtotal;
  const grandTotal = Math.max(0, subtotal + shippingCharge - cart.couponDiscount);

  const responsePayload = {
    cart,
    summary: {
      subtotal,
      tax: 0, // GST and tax removed per requirement
      shipping: shippingCharge,
      couponDiscount: cart.couponDiscount,
      grandTotal,
      totalItems: cart.totalItems,
    },
  };

  return sendSuccess(res, 200, "Cart fetched successfully.", responsePayload);
});

/**
 * @desc    Add item to cart or increment quantity
 * @route   POST /api/cart
 * @access  Private (Customer)
 */
const addToCart = catchAsync(async (req, res, next) => {
  const { productId, variantName = null, quantity = 1 } = req.body;
  const parsedQty = parseInt(quantity, 10) || 1;

  // 1) Verify product from DB
  const product = await Product.findById(productId);
  if (!product || product.status !== "approved") {
    return next(new AppError("Product unavailable.", 404));
  }

  let effectivePrice = product.discountPrice > 0 ? product.discountPrice : product.price;
  let availableStock = product.stock;

  // If variant specified, check variant price and variant stock from DB
  if (variantName && product.variants && product.variants.length > 0) {
    const variantDoc = product.variants.find((v) => v.name === variantName);
    if (!variantDoc) {
      return next(new AppError(`Selected variant "${variantName}" does not exist.`, 400));
    }
    if (variantDoc.stock <= 0) {
      return next(new AppError(`Variant "${variantName}" is Not Available.`, 400));
    }
    effectivePrice = variantDoc.price;
    availableStock = variantDoc.stock;
  } else if (availableStock <= 0) {
    return next(new AppError(`Product "${product.name}" is Not Available.`, 400));
  }

  if (availableStock < parsedQty) {
    return next(new AppError(`Only ${availableStock} units available in stock.`, 400));
  }

  // 2) Get user's cart
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  // 3) Check existing quantity
  const existingItem = cart.findItem(productId, variantName);
  const totalRequestedQty = (existingItem ? existingItem.quantity : 0) + parsedQty;

  if (totalRequestedQty > availableStock) {
    return next(
      new AppError(
        `Cannot add ${parsedQty} more. You already have ${existingItem.quantity} in your cart, and stock is ${availableStock}.`,
        400
      )
    );
  }

  cart.addItem({
    productId: product._id,
    variantName,
    quantity: parsedQty,
    price: effectivePrice,
    sellerId: product.seller,
  });

  await cart.save();
  const { cart: updatedCart } = await populateCart(req.user._id);

  return sendSuccess(res, 200, "Item added to cart.", {
    cart: updatedCart,
    summary: {
      subtotal: updatedCart.subtotal,
      tax: 0,
      shipping: 0,
      couponDiscount: updatedCart.couponDiscount,
      grandTotal: updatedCart.grandTotal,
      totalItems: updatedCart.totalItems,
    },
  });
});

/**
 * @desc    Update item quantity in cart
 * @route   PATCH /api/cart/items/:productId
 * @access  Private (Customer)
 */
const updateCartItemQuantity = catchAsync(async (req, res, next) => {
  const { productId } = req.params;
  const { quantity, variantName = null } = req.body;
  const newQty = parseInt(quantity, 10);

  if (newQty < 1) {
    return next(new AppError("Quantity must be at least 1. Use remove to delete item.", 400));
  }

  const product = await Product.findById(productId);
  if (!product || product.status !== "approved") {
    return next(new AppError("Product unavailable.", 404));
  }

  let availableStock = product.stock;
  if (variantName && product.variants && product.variants.length > 0) {
    const vDoc = product.variants.find((v) => v.name === variantName);
    if (vDoc) availableStock = vDoc.stock;
  }

  if (newQty > availableStock) {
    return next(new AppError(`Only ${availableStock} units available in stock.`, 400));
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    return next(new AppError("Cart not found.", 404));
  }

  const item = cart.findItem(productId, variantName);
  if (!item) {
    return next(new AppError("Item not found in cart.", 404));
  }

  item.quantity = newQty;
  await cart.save();

  const { cart: updatedCart } = await populateCart(req.user._id);

  return sendSuccess(res, 200, "Cart item quantity updated.", {
    cart: updatedCart,
    summary: {
      subtotal: updatedCart.subtotal,
      tax: 0,
      shipping: 0,
      couponDiscount: updatedCart.couponDiscount,
      grandTotal: updatedCart.grandTotal,
      totalItems: updatedCart.totalItems,
    },
  });
});

/**
 * @desc    Remove single product from cart
 * @route   DELETE /api/cart/items/:productId
 * @access  Private (Customer)
 */
const removeFromCart = catchAsync(async (req, res, next) => {
  const { productId } = req.params;
  const variantName = req.query.variantName || req.body?.variantName || null;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    return next(new AppError("Cart not found.", 404));
  }

  cart.removeItem(productId, variantName);
  await cart.save();

  const { cart: updatedCart } = await populateCart(req.user._id);

  return sendSuccess(res, 200, "Item removed from cart.", {
    cart: updatedCart,
    summary: {
      subtotal: updatedCart.subtotal,
      tax: 0,
      shipping: 0,
      couponDiscount: updatedCart.couponDiscount,
      grandTotal: updatedCart.grandTotal,
      totalItems: updatedCart.totalItems,
    },
  });
});

/**
 * @desc    Clear all items from cart
 * @route   DELETE /api/cart
 * @access  Private (Customer)
 */
const clearCart = catchAsync(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.clearCart();
    await cart.save();
  }

  return sendSuccess(res, 200, "Cart cleared successfully.", {
    cart,
    summary: { subtotal: 0, tax: 0, shipping: 0, couponDiscount: 0, grandTotal: 0, totalItems: 0 },
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeFromCart,
  clearCart,
};
