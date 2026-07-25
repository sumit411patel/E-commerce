/**
 * @file SellerProductsPage.jsx
 * @description Sales Person (Vendor) Product Management Page.
 * Vendors can ONLY view, add, edit, and delete their own products.
 */

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../../redux/slices/productSlice";
import { fetchCategories } from "../../redux/slices/categorySlice";
import productService from "../../services/productService";
import { toast } from "react-hot-toast";
import {
  FiBox,
  FiPlus,
  FiEdit,
  FiTrash2,
  FiSearch,
  FiUploadCloud,
  FiX,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiImage,
  FiDollarSign,
  FiTag,
  FiInfo
} from "react-icons/fi";

const SellerProductsPage = () => {
  const dispatch = useDispatch();
  const { myProducts, loading } = useSelector((state) => state.products);
  const { categories } = useSelector((state) => state.categories);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Form State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [stock, setStock] = useState("");
  const [sku, setSku] = useState("");
  const [weight, setWeight] = useState("");
  const [tags, setTags] = useState("");

  // Variants State (Size for clothes, Models for mobile/electronics)
  const [variantType, setVariantType] = useState("none");
  const [variants, setVariants] = useState([]);

  // Multi-image state
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  // Compute Main Categories & Sub-Categories
  const mainCategories = categories.filter((c) => !c.parent);
  const availableSubCategories = categories.filter((c) => {
    if (!c.parent) return false;
    const parentId = typeof c.parent === "object" ? c.parent._id : c.parent;
    return parentId === mainCategory;
  });

  useEffect(() => {
    const params = {};
    if (statusFilter !== "all") params.status = statusFilter;
    dispatch(fetchMyProducts(params));
    dispatch(fetchCategories());
  }, [dispatch, statusFilter]);

  const handleOpenModal = (prod = null) => {
    if (prod) {
      setEditingProduct(prod);
      setName(prod.name);
      setDescription(prod.description);

      // Determine Main Category vs Sub-Category
      if (prod.category) {
        const catId = typeof prod.category === "object" ? prod.category._id : prod.category;
        const catObj = categories.find((c) => c._id === catId);
        if (catObj?.parent) {
          const parentId = typeof catObj.parent === "object" ? catObj.parent._id : catObj.parent;
          setMainCategory(parentId);
          setSubCategory(catObj._id);
        } else {
          setMainCategory(catId);
          setSubCategory("");
        }
      } else {
        setMainCategory("");
        setSubCategory("");
      }

      setBrand(prod.brand || "");
      setPrice(prod.price);
      setDiscountPrice(prod.discountPrice || "");
      setStock(prod.stock);
      setSku(prod.sku || "");
      setWeight(prod.weight || "");
      setTags(prod.tags ? prod.tags.join(", ") : "");
      setVariantType(prod.variantType || "none");
      setVariants(prod.variants || []);
      setExistingImages(prod.images || []);
      setImageFiles([]);
      setImagePreviews([]);
    } else {
      setEditingProduct(null);
      setName("");
      setDescription("");
      setMainCategory("");
      setSubCategory("");
      setBrand("");
      setPrice("");
      setDiscountPrice("");
      setStock("");
      setSku("");
      setWeight("");
      setTags("");
      setVariantType("none");
      setVariants([]);
      setExistingImages([]);
      setImageFiles([]);
      setImagePreviews([]);
    }
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setImageFiles((prev) => [...prev, ...files]);
      const newPreviews = files.map((file) => URL.createObjectURL(file));
      setImagePreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleDeleteExistingImage = async (publicId) => {
    if (!editingProduct) return;
    try {
      await productService.deleteProductImage(editingProduct._id, publicId);
      setExistingImages((prev) => prev.filter((img) => img.public_id !== publicId));
      toast.success("Image removed.");
    } catch {
      toast.error("Failed to delete image.");
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [...prev, { name: "", price: price || "", discountPrice: discountPrice || "", stock: "10" }]);
  };

  const removeVariantRow = (index) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleVariantChange = (index, field, value) => {
    setVariants((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const selectedCategory = subCategory || mainCategory;

    if (variantType === "none" && (!price || parseFloat(price) <= 0)) {
      toast.error("Please provide a valid base product price.");
      return;
    }

    if (!name.trim() || !selectedCategory || !description.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (variantType !== "none") {
      if (variants.length === 0) {
        toast.error(`Please add at least one ${variantType === "size" ? "Size" : "Model"} variant.`);
        return;
      }
      const invalidVariant = variants.find((v) => !v.name?.trim() || !v.price || parseFloat(v.price) <= 0);
      if (invalidVariant) {
        toast.error("Please provide a valid name and price for all variants.");
        return;
      }
    }

    // Sanitize variant prices, discountPrices & stock
    let sanitizedVariants = [];
    if (variantType !== "none" && variants.length > 0) {
      sanitizedVariants = variants.map((v) => ({
        name: v.name.trim(),
        price: parseFloat(v.price) || 0,
        discountPrice: v.discountPrice ? parseFloat(v.discountPrice) : 0,
        stock: parseInt(v.stock, 10) || 0,
      }));
    }

    const effectivePrice = sanitizedVariants.length > 0 ? sanitizedVariants[0].price : parseFloat(price);
    const effectiveDiscountPrice = sanitizedVariants.length > 0
      ? (sanitizedVariants[0].discountPrice || 0)
      : (discountPrice ? parseFloat(discountPrice) : 0);

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("category", selectedCategory);
    formData.append("brand", brand.trim());
    formData.append("price", effectivePrice);
    if (effectiveDiscountPrice) formData.append("discountPrice", effectiveDiscountPrice);
    
    // Calculate total stock if variant exists
    let computedStock = stock;
    if (variantType !== "none" && sanitizedVariants.length > 0) {
      computedStock = sanitizedVariants.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
    }
    formData.append("stock", computedStock || 0);

    if (sku) formData.append("sku", sku.trim());
    if (weight) formData.append("weight", weight);
    if (tags) formData.append("tags", tags);

    formData.append("variantType", variantType);
    formData.append("variants", JSON.stringify(sanitizedVariants));

    imageFiles.forEach((file) => {
      formData.append("images", file);
    });

    if (editingProduct) {
      const res = await dispatch(updateProduct({ id: editingProduct._id, formData }));
      if (updateProduct.fulfilled.match(res)) {
        toast.success("Product updated successfully!");
        setModalOpen(false);
        dispatch(fetchMyProducts());
      } else {
        toast.error(res.payload || "Failed to update product.");
      }
    } else {
      const res = await dispatch(createProduct(formData));
      if (createProduct.fulfilled.match(res)) {
        toast.success("Product submitted! Pending admin approval.");
        setModalOpen(false);
        dispatch(fetchMyProducts());
      } else {
        toast.error(res.payload || "Failed to create product.");
      }
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteConfirmId) return;
    const res = await dispatch(deleteProduct(deleteConfirmId));
    if (deleteProduct.fulfilled.match(res)) {
      toast.success("Product deleted successfully!");
      setDeleteConfirmId(null);
    } else {
      toast.error(res.payload || "Failed to delete product.");
      setDeleteConfirmId(null);
    }
  };

  // Filter products by search & status
  const filteredProducts = myProducts.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.brand?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 fade-in">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-indigo-900/40">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-extrabold uppercase tracking-widest mb-1">
            <FiBox /> Vendor Portal
          </div>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
            My Products Catalog
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1">
            Add, update stock & price, manage Cloudinary images, and view approval status.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm rounded-2xl shadow-lg shadow-indigo-500/30 transition-all cursor-pointer"
        >
          <FiPlus className="text-lg" /> Add New Product
        </button>
      </div>

      {/* Search & Status Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-md w-full">
          <input
            type="text"
            placeholder="Search my products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
          />
          <FiSearch className="absolute left-3.5 top-3 text-slate-400" />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {["all", "pending", "approved", "rejected", "hidden"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                statusFilter === status
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 font-medium text-sm">Loading your products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <FiBox className="text-4xl text-slate-300 mx-auto mb-3" />
            <h3 className="font-heading font-bold text-slate-800 text-lg">No Products Found</h3>
            <p className="text-slate-500 text-xs mt-1">Start by adding your first product listing.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4 text-center">Stock</th>
                  <th className="py-3.5 px-4 text-center">Approval Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((prod) => (
                  <tr key={prod._id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Thumbnail & Title */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {prod.thumbnail ? (
                            <img src={prod.thumbnail} alt={prod.name} className="w-full h-full object-cover" />
                          ) : (
                            <FiImage className="text-slate-400 text-lg" />
                          )}
                        </div>
                        <div>
                          <p className="font-heading font-bold text-slate-900 text-sm line-clamp-1">{prod.name}</p>
                          <p className="text-xs text-slate-400 font-mono">SKU: {prod.sku || "N/A"}</p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {prod.category?.parent?.name ? `${prod.category.parent.name} → ` : ""}
                        {prod.category?.name || "General"}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {prod.variantType && prod.variantType !== "none" && prod.variants && prod.variants.length > 0 ? (
                        <div>
                          <span>₹{(prod.variants[0]?.price || prod.price).toLocaleString("en-IN")}</span>
                          <span className="block text-[10px] text-purple-700 font-extrabold bg-purple-50 px-1.5 py-0.5 rounded w-fit mt-0.5 border border-purple-100">
                            {prod.variants[0]?.name}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span>₹{prod.price.toLocaleString("en-IN")}</span>
                          {prod.discountPrice > 0 && (
                            <span className="block text-[11px] text-emerald-600 font-medium">
                              Offer: ₹{prod.discountPrice.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Stock */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          prod.stock > 5
                            ? "bg-emerald-50 text-emerald-700"
                            : prod.stock > 0
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {prod.stock > 0 ? `${prod.stock} units` : "Out of Stock"}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 text-center">
                      {prod.status === "approved" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <FiCheckCircle /> Approved
                        </span>
                      )}
                      {prod.status === "pending" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100">
                          <FiClock /> Awaiting Admin Review
                        </span>
                      )}
                      {prod.status === "rejected" && (
                        <div className="relative group inline-block">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100 cursor-help">
                            <FiAlertCircle /> Rejected
                          </span>
                          {prod.rejectionReason && (
                            <div className="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-900 text-white text-[11px] rounded-xl shadow-xl z-20">
                              Reason: {prod.rejectionReason}
                            </div>
                          )}
                        </div>
                      )}
                      {prod.status === "hidden" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                          Hidden by Admin
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-6 text-right space-x-1">
                      <button
                        onClick={() => handleOpenModal(prod)}
                        className="p-2 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Edit Product"
                      >
                        <FiEdit className="text-base" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(prod._id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Product"
                      >
                        <FiTrash2 className="text-base" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 space-y-5 border border-slate-100 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-heading font-extrabold text-xl text-slate-900">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
                <FiX className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Product Title */}
              <div>
                <label className="form-label">Product Name *</label>
                <input
                  type="text"
                  placeholder="e.g. iPhone 15 Pro Max 256GB"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              {/* Main Category & Sub-Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Main Category *</label>
                  <select
                    value={mainCategory}
                    onChange={(e) => {
                      setMainCategory(e.target.value);
                      setSubCategory("");
                    }}
                    className="form-input"
                    required
                  >
                    <option value="">-- Select Main Category --</option>
                    {mainCategories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Sub-Category (Optional)</label>
                  <select
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className={`form-input ${!mainCategory || availableSubCategories.length === 0 ? "opacity-60 bg-slate-50" : ""}`}
                    disabled={!mainCategory || availableSubCategories.length === 0}
                  >
                    <option value="">
                      {!mainCategory
                        ? "-- Select Main Category First --"
                        : availableSubCategories.length === 0
                        ? "-- No Sub-Categories Available --"
                        : "-- Select Sub-Category --"}
                    </option>
                    {availableSubCategories.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Brand */}
              <div>
                <label className="form-label">Brand</label>
                <input
                  type="text"
                  placeholder="e.g. Apple, Sony, Nike"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="form-input"
                />
              </div>

              {/* Top Price & Discount Price (Only shown when NO variants exist) */}
              {variantType === "none" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 fade-in">
                  <div>
                    <label className="form-label">Base / Starting Price (₹) *</label>
                    <input
                      type="number"
                      placeholder="1299"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="form-input"
                      min="0"
                      required={variantType === "none"}
                    />
                  </div>
                  <div>
                    <label className="form-label">Discount Price (₹) (Optional)</label>
                    <input
                      type="number"
                      placeholder="999"
                      value={discountPrice}
                      onChange={(e) => setDiscountPrice(e.target.value)}
                      className="form-input"
                      min="0"
                    />
                  </div>
                </div>
              )}

              {/* Product Variant Section (Size / Model with separate stock & prices) */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="form-label mb-0 text-indigo-700 font-bold flex items-center gap-1.5">
                    <FiTag /> Product Variant Type
                  </label>
                  <select
                    value={variantType}
                    onChange={(e) => {
                      setVariantType(e.target.value);
                      if (e.target.value === "none") setVariants([]);
                      else if (variants.length === 0) setVariants([{ name: "", price: price || "", discountPrice: discountPrice || "", stock: "10" }]);
                    }}
                    className="form-input text-xs w-auto py-1 px-3"
                  >
                    <option value="none">No Variants (Single Item)</option>
                    <option value="size">Size Variants (Clothing/Shoes)</option>
                    <option value="model">Model Variants (Electronics/Mobiles)</option>
                  </select>
                </div>

                {variantType !== "none" && (
                  <div className="space-y-3 pt-2">
                    <p className="text-[11px] text-slate-500">
                      Store separate base price, discount price, and stock for each {variantType === "size" ? "size (e.g. S, M, L, XL)" : "model (e.g. 128GB, 256GB, Pro)"}.
                    </p>

                    {variants.map((v, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row items-center gap-2 bg-white p-3 rounded-2xl border border-slate-200 text-xs shadow-sm">
                        <div className="flex-1 w-full">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5 sm:hidden">Variant Name</label>
                          <input
                            type="text"
                            placeholder={variantType === "size" ? "Size (e.g. M)" : "Model (e.g. 256GB)"}
                            value={v.name}
                            onChange={(e) => handleVariantChange(idx, "name", e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                            required
                          />
                        </div>
                        <div className="w-full sm:w-28">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5 sm:hidden">Base Price (₹)</label>
                          <input
                            type="number"
                            placeholder="Base Price ₹ *"
                            value={v.price}
                            onChange={(e) => handleVariantChange(idx, "price", e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                            min="0"
                            required
                          />
                        </div>
                        <div className="w-full sm:w-32">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5 sm:hidden">Discount Price (₹)</label>
                          <input
                            type="number"
                            placeholder="Discount ₹ (Opt)"
                            value={v.discountPrice || ""}
                            onChange={(e) => handleVariantChange(idx, "discountPrice", e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-emerald-700 font-semibold"
                            min="0"
                          />
                        </div>
                        <div className="w-full sm:w-24">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5 sm:hidden">Stock</label>
                          <input
                            type="number"
                            placeholder="Stock"
                            value={v.stock}
                            onChange={(e) => handleVariantChange(idx, "stock", e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                            min="0"
                            required
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeVariantRow(idx)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer self-end sm:self-center"
                          title="Remove variant"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={addVariantRow}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <FiPlus /> Add Another {variantType === "size" ? "Size" : "Model"}
                    </button>
                  </div>
                )}
              </div>

              {/* Stock, SKU, Weight */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="form-label">
                    {variantType !== "none" ? "Total Stock (Auto-calculated)" : "Stock Quantity *"}
                  </label>
                  <input
                    type="number"
                    placeholder="50"
                    value={variantType !== "none" ? variants.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0) : stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="form-input"
                    min="0"
                    disabled={variantType !== "none"}
                    required={variantType === "none"}
                  />
                </div>
                <div>
                  <label className="form-label">SKU (Auto if blank)</label>
                  <input
                    type="text"
                    placeholder="PRD-1234"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Weight (grams)</label>
                  <input
                    type="number"
                    placeholder="250"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="form-input"
                    min="0"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="form-label">Description (Min 20 chars) *</label>
                <textarea
                  rows="4"
                  placeholder="Provide detailed specifications, features, and warranty details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="form-input"
                  required
                ></textarea>
              </div>

              {/* Tags */}
              <div>
                <label className="form-label">Search Tags (Comma separated)</label>
                <input
                  type="text"
                  placeholder="smartphone, 5g, flagship, apple"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="form-input"
                />
              </div>

              {/* Cloudinary Multiple Image Upload */}
              <div>
                <label className="form-label">Product Images (Cloudinary)</label>
                
                {/* Existing Images */}
                {existingImages.length > 0 && (
                  <div className="flex items-center gap-3 mb-3 overflow-x-auto pb-2">
                    {existingImages.map((img) => (
                      <div key={img.public_id} className="relative w-16 h-16 rounded-xl border border-slate-200 overflow-hidden flex-shrink-0 group">
                        <img src={img.url} alt="Product" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleDeleteExistingImage(img.public_id)}
                          className="absolute inset-0 bg-rose-900/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload New Files */}
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-200 rounded-2xl hover:border-indigo-500 hover:bg-indigo-50/30 cursor-pointer transition-all">
                  <FiUploadCloud className="text-2xl text-indigo-600 mb-1" />
                  <span className="text-xs font-semibold text-slate-700">Click to upload multiple images</span>
                  <span className="text-[10px] text-slate-400">JPG, PNG, WEBP up to 5MB</span>
                  <input type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
                </label>

                {/* New Image Previews */}
                {imagePreviews.length > 0 && (
                  <div className="flex items-center gap-3 mt-3 overflow-x-auto">
                    {imagePreviews.map((src, idx) => (
                      <div key={idx} className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden flex-shrink-0">
                        <img src={src} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : editingProduct ? "Update Product" : "Submit Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 border border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mx-auto">
              <FiTrash2 />
            </div>
            <h3 className="font-heading font-extrabold text-lg text-slate-900">Delete Product?</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to delete this product? All images and catalog listings will be permanently removed.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProduct}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-rose-200 transition-all"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SellerProductsPage;
