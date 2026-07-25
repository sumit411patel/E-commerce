/**
 * @file product.controller.js
 * @description Controllers for Product CRUD, Cloudinary multi-image uploads, Vendor ownership isolation & Admin moderation.
 */

const Product = require("../models/Product.model");
const Category = require("../models/Category.model");
const User = require("../models/User.model");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendSuccess, getPagination } = require("../utils/response.util");
const { uploadToCloudinary, deleteFromCloudinary } = require("../config/cloudinary");

/**
 * @desc    Create a new product (Salesperson or Admin)
 * @route   POST /api/products
 * @access  Private (Salesperson, Admin)
 */
const createProduct = catchAsync(async (req, res, next) => {
  const { name, description, category, brand, price, discountPrice, stock, sku, weight, tags, variantType, variants } = req.body;

  // 1) Verify category exists and is active
  const categoryExists = await Category.findById(category);
  if (!categoryExists) {
    return next(new AppError("Category not found.", 404));
  }

  // 2) Parse tags and variants array if JSON string
  let parsedTags = [];
  if (tags) {
    parsedTags = typeof tags === "string" ? tags.split(",").map((t) => t.trim()) : tags;
  }

  let parsedVariants = [];
  if (variants) {
    try {
      parsedVariants = typeof variants === "string" ? JSON.parse(variants) : variants;
    } catch (e) {
      parsedVariants = [];
    }
  }

  // 3) Upload images to Cloudinary (up to 10)
  const imageObjects = [];
  if (req.files && req.files.length > 0) {
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const uploadResult = await uploadToCloudinary(file.path, "ecommerce/products");
      if (uploadResult) {
        imageObjects.push({
          public_id: uploadResult.public_id,
          url: uploadResult.url,
          isPrimary: i === 0, // First image is thumbnail by default
        });
      }
    }
  }

  // 4) Determine status: Admin products auto-approve, Vendor products start as 'pending'
  const initialStatus = req.user.role === "admin" ? "approved" : "pending";

  // Compute total stock & sync main price/discountPrice if variants present
  let totalStock = parseInt(stock, 10) || 0;
  let finalPrice = parseFloat(price) || 0;
  let finalDiscountPrice = discountPrice ? parseFloat(discountPrice) : 0;

  if (variantType && variantType !== "none" && parsedVariants.length > 0) {
    totalStock = parsedVariants.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
    if (parsedVariants[0]) {
      finalPrice = parseFloat(parsedVariants[0].price) || finalPrice;
      finalDiscountPrice = parseFloat(parsedVariants[0].discountPrice) || 0;
    }
  }

  // 5) Create product with seller reference
  const product = await Product.create({
    name,
    description,
    category,
    seller: req.user._id, // Set logged in user as seller
    brand: brand || "",
    price: finalPrice,
    discountPrice: finalDiscountPrice,
    variantType: variantType || "none",
    variants: parsedVariants,
    stock: totalStock,
    sku: sku || undefined,
    weight: weight ? parseFloat(weight) : 0,
    tags: parsedTags,
    images: imageObjects,
    status: initialStatus,
  });

  return sendSuccess(res, 201, "Product created successfully.", { product });
});

/**
 * @desc    Get products list (Filtered by Role & Query Params)
 * @route   GET /api/products
 * @access  Public (Guest/Customer) | Private (Vendor / Admin)
 */
const getAllProducts = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const skip = (page - 1) * limit;

  const { search, category, brand, minPrice, maxPrice, status, isFeatured, seller, sort } = req.query;
  const filter = {};

  // Role Access Isolation:
  // If request comes from a Sales Person (Vendor) viewing their portal, restrict to OWN products ONLY
  if (req.user && req.user.role === "salesperson" && req.query.myProducts === "true") {
    filter.seller = req.user._id; // STRICT ISOLATION: Product.find({ seller: req.user.id })
    if (status) filter.status = status;
  } else if (req.user && req.user.role === "admin") {
    // Admin can see everything or filter by status/seller
    if (status) filter.status = status;
    if (seller) filter.seller = seller;
  } else {
    // Public Customers only see APPROVED products belonging to ACTIVE (non-blocked) vendors/admins
    filter.status = "approved";
    const activeSellers = await User.find({ isActive: true, role: { $in: ["salesperson", "admin"] } }).select("_id");
    const activeSellerIds = activeSellers.map((u) => u._id);
    filter.seller = { $in: activeSellerIds };
  }

  // Filters
  if (category) {
    // If category provided, also include all sub-categories under this parent category
    const subCategories = await Category.find({ parent: category }).select("_id");
    const subCatIds = subCategories.map((c) => c._id);
    filter.category = { $in: [category, ...subCatIds] };
  }

  if (brand) filter.brand = { $regex: brand, $options: "i" };
  if (isFeatured !== undefined) filter.isFeatured = isFeatured === "true";

  if (req.query.minRating) {
    filter.averageRating = { $gte: parseFloat(req.query.minRating) };
  }

  if (req.query.inStock === "true") {
    filter.stock = { $gt: 0 };
  }

  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { brand: { $regex: search, $options: "i" } },
      { tags: { $in: [new RegExp(search, "i")] } },
    ];
  }

  // Sorting
  let sortOption = { createdAt: -1 }; // Newest default
  if (sort === "oldest") sortOption = { createdAt: 1 };
  if (sort === "price_asc") sortOption = { price: 1 };
  if (sort === "price_desc") sortOption = { price: -1 };
  if (sort === "rating") sortOption = { averageRating: -1 };
  if (sort === "popular") sortOption = { totalSold: -1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .populate("seller", "firstName lastName storeName email")
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  const pagination = getPagination(page, limit, total);
  return sendSuccess(res, 200, "Products fetched successfully.", { products }, pagination);
});

/**
 * @desc    Get single product by ID or Slug
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  // Query by ObjectId or by Slug
  const query = id.match(/^[0-9a-fA-F]{24}$/) ? { _id: id } : { slug: id };

  const product = await Product.findOne(query)
    .populate("category", "name slug")
    .populate("seller", "firstName lastName storeName storeDescription email phone avatar");

  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  // If vendor tries to inspect another seller's unapproved product
  if (
    req.user &&
    req.user.role === "salesperson" &&
    product.seller._id.toString() !== req.user._id.toString() &&
    product.status !== "approved"
  ) {
    return next(new AppError("You are not authorized to view this product.", 403));
  }

  return sendSuccess(res, 200, "Product details fetched successfully.", { product });
});

/**
 * @desc    Update product details & stock/price (Salesperson updates own, Admin updates any)
 * @route   PUT /api/products/:id
 * @access  Private (Salesperson, Admin)
 */
const updateProduct = catchAsync(async (req, res, next) => {
  let product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  // Vendor ownership check
  if (req.user.role === "salesperson" && product.seller.toString() !== req.user._id.toString()) {
    return next(new AppError("Access Denied! You can only edit your own products.", 403));
  }

  const { name, description, category, brand, price, discountPrice, stock, sku, weight, tags, variantType, variants } = req.body;

  if (name) product.name = name;
  if (description) product.description = description;
  if (category) product.category = category;
  if (brand !== undefined) product.brand = brand;
  if (price !== undefined) product.price = parseFloat(price);
  if (discountPrice !== undefined) product.discountPrice = parseFloat(discountPrice);
  if (variantType !== undefined) product.variantType = variantType;
  if (variants !== undefined) {
    try {
      product.variants = typeof variants === "string" ? JSON.parse(variants) : variants;
    } catch (e) {
      product.variants = [];
    }
  }

  if (product.variantType && product.variantType !== "none" && product.variants.length > 0) {
    product.stock = product.variants.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);

    // Sanitize variant prices, discountPrices, & stock
    product.variants.forEach((v) => {
      v.price = parseFloat(v.price) || 0;
      v.discountPrice = parseFloat(v.discountPrice) || 0;
      v.stock = parseInt(v.stock, 10) || 0;
    });

    // Sync product main price and discount price to the first variant
    if (product.variants[0]) {
      if (product.variants[0].price > 0) {
        product.price = parseFloat(product.variants[0].price);
      }
      product.discountPrice = parseFloat(product.variants[0].discountPrice) || 0;
    }
  } else if (stock !== undefined) {
    product.stock = parseInt(stock, 10);
  }

  if (sku !== undefined) product.sku = sku;
  if (weight !== undefined) product.weight = parseFloat(weight);

  if (tags) {
    product.tags = typeof tags === "string" ? tags.split(",").map((t) => t.trim()) : tags;
  }

  // Upload any additional new images
  if (req.files && req.files.length > 0) {
    for (let i = 0; i < req.files.length; i++) {
      const uploadResult = await uploadToCloudinary(req.files[i].path, "ecommerce/products");
      if (uploadResult) {
        product.images.push({
          public_id: uploadResult.public_id,
          url: uploadResult.url,
          isPrimary: product.images.length === 0,
        });
      }
    }
  }

  // If vendor updates a rejected/approved product, revert status back to 'pending' for re-review if name/price changed
  if (req.user.role === "salesperson" && product.status === "rejected") {
    product.status = "pending";
    product.rejectionReason = null;
  }

  await product.save();

  return sendSuccess(res, 200, "Product updated successfully.", { product });
});

/**
 * @desc    Delete product (Salesperson deletes own, Admin deletes any)
 * @route   DELETE /api/products/:id
 * @access  Private (Salesperson, Admin)
 */
const deleteProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  // Vendor ownership check
  if (req.user.role === "salesperson" && product.seller.toString() !== req.user._id.toString()) {
    return next(new AppError("Access Denied! You can only delete your own products.", 403));
  }

  // Delete all Cloudinary images associated with this product
  if (product.images && product.images.length > 0) {
    for (const img of product.images) {
      if (img.public_id) {
        await deleteFromCloudinary(img.public_id);
      }
    }
  }

  await Product.findByIdAndDelete(req.params.id);

  return sendSuccess(res, 200, "Product deleted successfully.");
});

/**
 * @desc    Delete a single image from product
 * @route   DELETE /api/products/:id/images/:publicId
 * @access  Private (Salesperson, Admin)
 */
const deleteProductImage = catchAsync(async (req, res, next) => {
  const { id, publicId } = req.params;

  const product = await Product.findById(id);
  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  if (req.user.role === "salesperson" && product.seller.toString() !== req.user._id.toString()) {
    return next(new AppError("Access Denied!", 403));
  }

  // Remove from Cloudinary
  await deleteFromCloudinary(publicId);

  // Remove from product images array
  product.images = product.images.filter((img) => img.public_id !== publicId);

  // If we deleted the primary thumbnail, set first remaining image as primary
  if (product.images.length > 0 && !product.images.some((img) => img.isPrimary)) {
    product.images[0].isPrimary = true;
  }

  await product.save();

  return sendSuccess(res, 200, "Product image deleted successfully.", { product });
});

/**
 * @desc    Set primary thumbnail image
 * @route   PATCH /api/products/:id/primary-image
 * @access  Private (Salesperson, Admin)
 */
const setPrimaryImage = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { publicId } = req.body;

  const product = await Product.findById(id);
  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  if (req.user.role === "salesperson" && product.seller.toString() !== req.user._id.toString()) {
    return next(new AppError("Access Denied!", 403));
  }

  product.images.forEach((img) => {
    img.isPrimary = img.public_id === publicId;
  });

  await product.save();

  return sendSuccess(res, 200, "Primary image updated successfully.", { product });
});

// ─── ADMIN-ONLY CONTROLLERS ───────────────────────────────────────────────────

/**
 * @desc    Admin Approve Product
 * @route   PATCH /api/products/:id/approve
 * @access  Private (Admin only)
 */
const adminApproveProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { status: "approved", rejectionReason: null },
    { new: true }
  );

  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  return sendSuccess(res, 200, "Product approved successfully.", { product });
});

/**
 * @desc    Admin Reject Product
 * @route   PATCH /api/products/:id/reject
 * @access  Private (Admin only)
 */
const adminRejectProduct = catchAsync(async (req, res, next) => {
  const { reason } = req.body;

  if (!reason) {
    return next(new AppError("Please provide a rejection reason.", 400));
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { status: "rejected", rejectionReason: reason },
    { new: true }
  );

  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  return sendSuccess(res, 200, "Product rejected.", { product });
});

/**
 * @desc    Admin Toggle Hide/Restore Product
 * @route   PATCH /api/products/:id/toggle-hide
 * @access  Private (Admin only)
 */
const adminToggleHideProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  product.status = product.status === "hidden" ? "approved" : "hidden";
  await product.save();

  return sendSuccess(res, 200, `Product status changed to ${product.status}.`, { product });
});

/**
 * @desc    Admin Toggle Featured Product Status
 * @route   PATCH /api/products/:id/toggle-featured
 * @access  Private (Admin only)
 */
const adminToggleFeaturedProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  product.isFeatured = !product.isFeatured;
  await product.save();

  return sendSuccess(res, 200, `Product featured status set to ${product.isFeatured}.`, { product });
});

module.exports = {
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
};
