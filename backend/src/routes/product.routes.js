/**
 * @file product.routes.js
 * @description Product REST API routes (Public browsing, Vendor management, Admin moderation).
 */

const express = require("express");
const router = express.Router();
const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  deleteProductImage,
  setPrimaryImage,
  adminApproveProduct,
  adminRejectProduct,
  adminToggleHideProduct,
  adminToggleFeaturedProduct,
} = require("../controllers/product.controller");
const { protect, restrictTo, optionalAuth } = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");
const { createProductValidation, updateProductValidation } = require("../validators/product.validator");

// Public Routes (Optional Auth to identify Admin/Vendor roles)
router.get("/", optionalAuth, getAllProducts);
router.get("/:id", optionalAuth, getProductById);

// Protected Routes (Salesperson / Admin)
router.use(protect);

router.post("/", restrictTo("salesperson", "admin"), upload.array("images", 10), createProductValidation, createProduct);
router.put("/:id", restrictTo("salesperson", "admin"), upload.array("images", 10), updateProductValidation, updateProduct);
router.delete("/:id", restrictTo("salesperson", "admin"), deleteProduct);

router.delete("/:id/images/:publicId", restrictTo("salesperson", "admin"), deleteProductImage);
router.patch("/:id/primary-image", restrictTo("salesperson", "admin"), setPrimaryImage);

// Admin Only Moderation Routes
router.patch("/:id/approve", restrictTo("admin"), adminApproveProduct);
router.patch("/:id/reject", restrictTo("admin"), adminRejectProduct);
router.patch("/:id/toggle-hide", restrictTo("admin"), adminToggleHideProduct);
router.patch("/:id/toggle-featured", restrictTo("admin"), adminToggleFeaturedProduct);

module.exports = router;
