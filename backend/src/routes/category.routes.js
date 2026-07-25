/**
 * @file category.routes.js
 * @description Category routes — Public view access, Admin-only mutations.
 */

const express = require("express");
const router = express.Router();
const {
  createCategory,
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
  toggleCategoryStatus,
} = require("../controllers/category.controller");
const { protect, restrictTo, optionalAuth } = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");
const { categoryValidation } = require("../validators/category.validator");

// Public Routes (Optional Auth to identify Admin role)
router.get("/", optionalAuth, getAllCategories);
router.get("/slug/:slug", getCategoryBySlug);
router.get("/:id", getCategoryById);

// Protected Admin-Only Routes
router.use(protect);
router.use(restrictTo("admin"));

router.post("/", upload.single("image"), categoryValidation, createCategory);
router.put("/:id", upload.single("image"), updateCategory);
router.delete("/:id", deleteCategory);
router.patch("/:id/toggle-status", toggleCategoryStatus);

module.exports = router;
