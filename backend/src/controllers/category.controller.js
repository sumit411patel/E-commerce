/**
 * @file category.controller.js
 * @description Controllers for Category CRUD, Status Toggling, and Hierarchy management (Admin only for mutations).
 */

const Category = require("../models/Category.model");
const Product = require("../models/Product.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess } = require("../utils/response.util");
const { uploadToCloudinary, deleteFromCloudinary } = require("../config/cloudinary");

/**
 * @desc    Create a new category (Admin only)
 * @route   POST /api/categories
 * @access  Private (Admin)
 */
const createCategory = catchAsync(async (req, res, next) => {
  const { name, description, parent, sortOrder } = req.body;

  // 1) Check if category name already exists
  const existing = await Category.findOne({ name: { $regex: new RegExp(`^${name}$`, "i") } });
  if (existing) {
    return next(new AppError(`Category '${name}' already exists.`, 400));
  }

  // 2) Validate parent category if specified
  if (parent) {
    const parentCategory = await Category.findById(parent);
    if (!parentCategory) {
      return next(new AppError("Parent category not found.", 404));
    }
  }

  // 3) Upload image to Cloudinary if provided
  let imageObj = { public_id: null, url: null };
  if (req.file) {
    const uploadResult = await uploadToCloudinary(req.file.path, "ecommerce/categories");
    if (uploadResult) {
      imageObj = uploadResult;
    }
  }

  // 4) Create category
  const category = await Category.create({
    name,
    description: description || "",
    parent: parent || null,
    sortOrder: sortOrder || 0,
    image: imageObj,
  });

  return sendSuccess(res, 201, "Category created successfully.", { category });
});

/**
 * @desc    Get all categories (Tree or Flat list)
 * @route   GET /api/categories
 * @access  Public (Only active for guest/customer, all for admin)
 */
const getAllCategories = catchAsync(async (req, res) => {
  const { mode, search } = req.query;
  const filter = {};

  // Non-admin or unauthenticated requests only see active categories
  if (!req.user || req.user.role !== "admin") {
    filter.isActive = true;
  }

  if (search) {
    filter.name = { $regex: search, $options: "i" };
  }

  // Fetch flat list or tree
  const categories = await Category.find(filter)
    .populate("parent", "name slug")
    .sort({ sortOrder: 1, name: 1 });

  // Dynamically calculate live product counts (direct + sub-categories)
  const allCategoryIds = categories.map((c) => c._id);
  const productCounts = await Product.aggregate([
    { $match: { category: { $in: allCategoryIds } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  const countMap = {};
  productCounts.forEach((item) => {
    countMap[item._id.toString()] = item.count;
  });

  const categoriesWithCounts = categories.map((cat) => {
    const catObj = cat.toObject();
    let totalProducts = countMap[cat._id.toString()] || 0;
    const childCategories = categories.filter(
      (c) => c.parent && (c.parent._id ? c.parent._id.toString() : c.parent.toString()) === cat._id.toString()
    );
    childCategories.forEach((child) => {
      totalProducts += countMap[child._id.toString()] || 0;
    });
    catObj.productCount = totalProducts;
    return catObj;
  });

  if (mode === "tree") {
    // Build nested parent -> children tree array
    const categoryMap = {};
    const tree = [];

    categoriesWithCounts.forEach((cat) => {
      categoryMap[cat._id.toString()] = { ...cat, children: [] };
    });

    categoriesWithCounts.forEach((cat) => {
      const catId = cat._id.toString();
      if (cat.parent && categoryMap[cat.parent._id ? cat.parent._id.toString() : cat.parent.toString()]) {
        categoryMap[cat.parent._id ? cat.parent._id.toString() : cat.parent.toString()].children.push(categoryMap[catId]);
      } else {
        tree.push(categoryMap[catId]);
      }
    });

    return sendSuccess(res, 200, "Categories tree fetched successfully.", { categories: tree });
  }

  return sendSuccess(res, 200, "Categories fetched successfully.", { categories: categoriesWithCounts });
});

/**
 * @desc    Get single category by ID
 * @route   GET /api/categories/:id
 * @access  Public
 */
const getCategoryById = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id)
    .populate("parent", "name slug")
    .populate("children", "name slug image productCount");

  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  return sendSuccess(res, 200, "Category details fetched successfully.", { category });
});

/**
 * @desc    Get single category by Slug
 * @route   GET /api/categories/slug/:slug
 * @access  Public
 */
const getCategoryBySlug = catchAsync(async (req, res, next) => {
  const category = await Category.findOne({ slug: req.params.slug })
    .populate("parent", "name slug")
    .populate("children", "name slug image productCount");

  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  return sendSuccess(res, 200, "Category fetched successfully.", { category });
});

/**
 * @desc    Update category (Admin only)
 * @route   PUT /api/categories/:id
 * @access  Private (Admin)
 */
const updateCategory = catchAsync(async (req, res, next) => {
  const { name, description, parent, sortOrder, isActive } = req.body;

  let category = await Category.findById(req.params.id);
  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  // 1) Prevent self-referencing parent
  if (parent && parent === req.params.id) {
    return next(new AppError("Category cannot be its own parent.", 400));
  }

  // 2) Check name duplicate if name changed
  if (name && name !== category.name) {
    const existing = await Category.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
      _id: { $ne: req.params.id },
    });
    if (existing) {
      return next(new AppError(`Category '${name}' already exists.`, 400));
    }
    category.name = name;
  }

  if (description !== undefined) category.description = description;
  if (parent !== undefined) category.parent = parent || null;
  if (sortOrder !== undefined) category.sortOrder = sortOrder;
  if (isActive !== undefined) category.isActive = isActive;

  // 3) Replace image if new file uploaded
  if (req.file) {
    // Delete old Cloudinary image
    if (category.image && category.image.public_id) {
      await deleteFromCloudinary(category.image.public_id);
    }

    const uploadResult = await uploadToCloudinary(req.file.path, "ecommerce/categories");
    if (uploadResult) {
      category.image = uploadResult;
    }
  }

  await category.save();

  return sendSuccess(res, 200, "Category updated successfully.", { category });
});

/**
 * @desc    Delete category (Admin only)
 * @route   DELETE /api/categories/:id
 * @access  Private (Admin)
 */
const deleteCategory = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  // 1) Check if products belong to this category
  const productCount = await Product.countDocuments({ category: req.params.id });
  if (productCount > 0) {
    return next(
      new AppError(
        `Cannot delete category '${category.name}' because it contains ${productCount} product(s). Please reassign or delete the products first.`,
        400
      )
    );
  }

  // 2) Check if child categories exist
  const childCount = await Category.countDocuments({ parent: req.params.id });
  if (childCount > 0) {
    return next(
      new AppError(
        `Cannot delete category '${category.name}' because it has ${childCount} sub-category(ies).`,
        400
      )
    );
  }

  // 3) Delete image from Cloudinary
  if (category.image && category.image.public_id) {
    await deleteFromCloudinary(category.image.public_id);
  }

  await Category.findByIdAndDelete(req.params.id);

  return sendSuccess(res, 200, "Category deleted successfully.");
});

/**
 * @desc    Toggle category status (Hide / Restore) (Admin only)
 * @route   PATCH /api/categories/:id/toggle-status
 * @access  Private (Admin)
 */
const toggleCategoryStatus = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  category.isActive = !category.isActive;
  await category.save();

  const actionMsg = category.isActive ? "restored (visible)" : "hidden (inactive)";
  return sendSuccess(res, 200, `Category has been ${actionMsg} successfully.`, { category });
});

module.exports = {
  createCategory,
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
  toggleCategoryStatus,
};
