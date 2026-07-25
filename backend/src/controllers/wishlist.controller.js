/**
 * @file wishlist.controller.js
 * @description Controller operations for customer Wishlist (Add, Remove, View, Move to Cart).
 */

const Wishlist = require("../models/Wishlist.model");
const Cart = require("../models/Cart.model");
const Product = require("../models/Product.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");

/**
 * @desc    Get user's wishlist
 * @route   GET /api/wishlist
 * @access  Private (Customer)
 */
const populateWishlistQuery = {
  path: "products.product",
  select: "name price discountPrice stock variantType variants thumbnail images status category brand averageRating reviewCount seller",
  populate: { path: "category seller", select: "name storeName" },
};

/**
 * @desc    Get user's wishlist
 * @route   GET /api/wishlist
 * @access  Private (Customer)
 */
const getWishlist = catchAsync(async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id }).populate(populateWishlistQuery);

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }

  // Filter out any deleted or non-approved products
  wishlist.products = wishlist.products.filter(
    (item) => item.product && item.product.status === "approved"
  );

  return sendSuccess(res, 200, "Wishlist fetched successfully.", { wishlist });
});

/**
 * @desc    Add product & variant to wishlist
 * @route   POST /api/wishlist
 * @access  Private (Customer)
 */
const addToWishlist = catchAsync(async (req, res, next) => {
  const { productId, variantName = null } = req.body;

  const product = await Product.findById(productId);
  if (!product || product.status !== "approved") {
    return next(new AppError("Product not found or unavailable.", 404));
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }

  const added = wishlist.addProduct(productId, variantName);
  if (!added) {
    return next(new AppError("This product variant is already in your wishlist.", 400));
  }

  await wishlist.save();
  await wishlist.populate(populateWishlistQuery);

  return sendSuccess(res, 200, "Product added to wishlist.", { wishlist });
});

/**
 * @desc    Remove product & variant from wishlist
 * @route   DELETE /api/wishlist/:productId
 * @access  Private (Customer)
 */
const removeFromWishlist = catchAsync(async (req, res, next) => {
  const { productId } = req.params;
  const variantName = req.query.variantName || req.body?.variantName || null;

  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    return next(new AppError("Wishlist not found.", 404));
  }

  const removed = wishlist.removeProduct(productId, variantName);
  if (!removed) {
    return next(new AppError("Product variant not found in wishlist.", 404));
  }

  await wishlist.save();
  await wishlist.populate(populateWishlistQuery);

  return sendSuccess(res, 200, "Product removed from wishlist.", { wishlist });
});

/**
 * @desc    Move item from wishlist to cart
 * @route   POST /api/wishlist/:productId/move-to-cart
 * @access  Private (Customer)
 */
const moveToCart = catchAsync(async (req, res, next) => {
  const { productId } = req.params;
  const variantName = req.body?.variantName || req.query?.variantName || null;

  // 1) Verify product exists & stock available
  const product = await Product.findById(productId);
  if (!product || product.status !== "approved") {
    return next(new AppError("Product unavailable.", 404));
  }

  let effectivePrice = product.discountPrice > 0 ? product.discountPrice : product.price;
  let availableStock = product.stock;

  if (variantName && product.variants && product.variants.length > 0) {
    const vDoc = product.variants.find((v) => v.name === variantName);
    if (vDoc) {
      effectivePrice = vDoc.price;
      availableStock = vDoc.stock;
    }
  }

  if (availableStock < 1) {
    return next(new AppError("Product is currently out of stock.", 400));
  }

  // 2) Remove from wishlist
  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (wishlist) {
    wishlist.removeProduct(productId, variantName);
    await wishlist.save();
    await wishlist.populate(populateWishlistQuery);
  }

  // 3) Add to cart
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  cart.addItem({
    productId: product._id,
    variantName: variantName || null,
    quantity: 1,
    price: effectivePrice,
    sellerId: product.seller,
  });

  await cart.save();

  return sendSuccess(res, 200, "Product moved from wishlist to cart.", { cart, wishlist });
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  moveToCart,
};
