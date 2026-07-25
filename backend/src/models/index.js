/**
 * @file index.js (models)
 * @description Central barrel export for all Mongoose models.
 *
 * Import all models from one place:
 *   const { User, Product, Order } = require('../models');
 *
 * Importing from this file also ensures all schemas are registered
 * with Mongoose before any populate() calls are made.
 */

const User     = require("./User.model");
const Category = require("./Category.model");
const Product  = require("./Product.model");
const Address  = require("./Address.model");
const Cart     = require("./Cart.model");
const Wishlist = require("./Wishlist.model");
const Order    = require("./Order.model");
const Review   = require("./Review.model");

module.exports = {
  User,
  Category,
  Product,
  Address,
  Cart,
  Wishlist,
  Order,
  Review,
};
