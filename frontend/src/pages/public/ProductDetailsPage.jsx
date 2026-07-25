/**
 * @file ProductDetailsPage.jsx
 * @description Product Details page with multi-image Cloudinary gallery, seller store card, stock status, discount breakdown, specs, and related items.
 */

import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchProductById, fetchProducts } from "../../redux/slices/productSlice";
import { addToWishlist, removeFromWishlist } from "../../redux/slices/wishlistSlice";
import { addToCart } from "../../redux/slices/cartSlice";
import ProductCard from "../../components/ui/ProductCard";
import ReviewList from "../../components/reviews/ReviewList";
import { toast } from "react-hot-toast";
import {
  FiStar,
  FiShoppingCart,
  FiHeart,
  FiShield,
  FiTruck,
  FiRotateCcw,
  FiChevronRight,
  FiBriefcase,
  FiPlus,
  FiMinus,
  FiCheckCircle,
  FiAlertCircle
} from "react-icons/fi";

const ProductDetailsPage = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { selectedProduct: product, products: relatedProducts, loading } = useSelector(
    (state) => state.products
  );
  const { wishlist } = useSelector((state) => state.wishlist);

  const [selectedImage, setSelectedImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("description");
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [guestWishlist, setGuestWishlist] = useState([]);

  useEffect(() => {
    dispatch(fetchProductById(id));
    const interval = setInterval(() => {
      dispatch(fetchProductById(id));
    }, 30000);
    return () => clearInterval(interval);
  }, [dispatch, id]);

  useEffect(() => {
    if (product) {
      setSelectedImage(product.thumbnail || product.images?.[0]?.url || "");
      if (product.variants && product.variants.length > 0) {
        setSelectedVariant(product.variants[0]);
      } else {
        setSelectedVariant(null);
      }
      if (product.category?._id) {
        dispatch(fetchProducts({ category: product.category._id, limit: 4 }));
      }
    }
  }, [product, dispatch]);

  // Sync guest wishlist from localStorage
  useEffect(() => {
    const syncGuestWishlist = () => {
      if (!isAuthenticated || !user) {
        const gw = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
        setGuestWishlist(gw);
      }
    };
    syncGuestWishlist();
    window.addEventListener("guestWishlistUpdated", syncGuestWishlist);
    window.addEventListener("storage", syncGuestWishlist);
    return () => {
      window.removeEventListener("guestWishlistUpdated", syncGuestWishlist);
      window.removeEventListener("storage", syncGuestWishlist);
    };
  }, [isAuthenticated, user]);

  if (loading || !product) {
    return (
      <div className="p-16 text-center">
        <div className="spinner mx-auto mb-3"></div>
        <p className="text-slate-500 font-medium text-sm">Loading product details...</p>
      </div>
    );
  }

  const isCustomer = isAuthenticated && user?.role === "customer";
  const currentVariantName = selectedVariant ? selectedVariant.name : null;

  // Determine if this product + selected variant is wishlisted
  const isWishlisted = isCustomer
    ? wishlist?.products?.some(
        (item) =>
          (item.product?._id === product._id || item.product === product._id) &&
          (item.variantName || null) === currentVariantName
      )
    : guestWishlist.some(
        (item) =>
          (typeof item === "object" ? item.productId : item) === product._id &&
          (typeof item === "object" ? (item.variantName || null) : null) === currentVariantName
      );

  const isVariantDiscounted = selectedVariant && selectedVariant.discountPrice > 0 && selectedVariant.discountPrice < selectedVariant.price;
  const isDiscounted = selectedVariant ? isVariantDiscounted : (product.discountPrice > 0 && product.discountPrice < product.price);

  const currentPrice = selectedVariant
    ? (isVariantDiscounted ? selectedVariant.discountPrice : selectedVariant.price)
    : (isDiscounted ? product.discountPrice : product.price);

  const originalPrice = selectedVariant ? selectedVariant.price : product.price;
  const currentStock = selectedVariant ? selectedVariant.stock : product.stock;
  const isAvailable = currentStock > 0;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      const guestCart = JSON.parse(localStorage.getItem("guest_cart") || "[]");
      const variantName = selectedVariant ? selectedVariant.name : null;
      const existingIdx = guestCart.findIndex(
        (item) => item.productId === product._id && item.variantName === variantName
      );
      if (existingIdx > -1) {
        guestCart[existingIdx].quantity += quantity;
      } else {
        guestCart.push({ productId: product._id, quantity, variantName, product });
      }
      localStorage.setItem("guest_cart", JSON.stringify(guestCart));
      window.dispatchEvent(new Event("guestCartUpdated"));
      toast.success(`Added ${quantity} x "${product.name}${selectedVariant ? ` (${selectedVariant.name})` : ""}" to Cart!`);
      return;
    }
    if (user?.role !== "customer") {
      toast.error("Only customer accounts can add items to cart.");
      return;
    }
    const res = await dispatch(addToCart({
      productId: product._id,
      variantName: selectedVariant ? selectedVariant.name : null,
      quantity,
    }));
    if (addToCart.fulfilled.match(res)) {
      toast.success(`Added ${quantity} x "${product.name}${selectedVariant ? ` (${selectedVariant.name})` : ""}" to Cart!`);
    } else {
      toast.error(res.payload || "Failed to add to cart.");
    }
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      const gw = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
      const existingIdx = gw.findIndex(
        (item) =>
          (typeof item === "object" ? item.productId : item) === product._id &&
          (typeof item === "object" ? (item.variantName || null) : null) === currentVariantName
      );

      if (existingIdx > -1) {
        gw.splice(existingIdx, 1);
        localStorage.setItem("guest_wishlist", JSON.stringify(gw));
        window.dispatchEvent(new Event("guestWishlistUpdated"));
        toast.success(`Removed "${product.name}${currentVariantName ? ` (${currentVariantName})` : ""}" from Wishlist.`);
      } else {
        gw.push({ productId: product._id, variantName: currentVariantName, product });
        localStorage.setItem("guest_wishlist", JSON.stringify(gw));
        window.dispatchEvent(new Event("guestWishlistUpdated"));
        toast.success(`Saved "${product.name}${currentVariantName ? ` (${currentVariantName})` : ""}" to Wishlist!`);
      }
      return;
    }

    if (user?.role !== "customer") {
      toast.error("Only customer accounts can save items to wishlist.");
      return;
    }

    if (isWishlisted) {
      const res = await dispatch(removeFromWishlist({ productId: product._id, variantName: currentVariantName }));
      if (removeFromWishlist.fulfilled.match(res)) {
        toast.success(`Removed "${product.name}${currentVariantName ? ` (${currentVariantName})` : ""}" from Wishlist.`);
      }
    } else {
      const res = await dispatch(addToWishlist({ productId: product._id, variantName: currentVariantName }));
      if (addToWishlist.fulfilled.match(res)) {
        toast.success(`Saved "${product.name}${currentVariantName ? ` (${currentVariantName})` : ""}" to Wishlist!`);
      } else {
        toast.error(res.payload || "Failed to add to wishlist.");
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-10">
      
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
        <Link to="/" className="hover:text-indigo-600">Home</Link>
        <FiChevronRight />
        <Link to="/products" className="hover:text-indigo-600">Products</Link>
        <FiChevronRight />
        <span className="text-slate-700 font-medium">{product.category?.name}</span>
        <FiChevronRight />
        <span className="text-slate-900 font-bold truncate max-w-xs">{product.name}</span>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm">
        
        {/* Left: Cloudinary Gallery */}
        <div className="space-y-4">
          <div className="w-full h-80 sm:h-96 rounded-2xl bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center p-4">
            {selectedImage ? (
              <img src={selectedImage} alt={product.name} className="max-h-full max-w-full object-contain" />
            ) : (
              <div className="text-slate-300 text-6xl">🛒</div>
            )}
          </div>

          {/* Thumbnails row */}
          {product.images && product.images.length > 0 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img.url)}
                  className={`w-16 h-16 rounded-xl border-2 overflow-hidden flex-shrink-0 transition-all cursor-pointer ${
                    selectedImage === img.url ? "border-indigo-600 shadow-md" : "border-slate-200 opacity-70"
                  }`}
                >
                  <img src={img.url} alt="Thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Actions */}
        <div className="space-y-6 flex flex-col justify-between">
          <div>
            {/* Category & Brand */}
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full border border-indigo-100">
                {product.category?.name || "Category"}
              </span>
              {product.brand && (
                <span className="bg-slate-100 text-slate-700 text-xs font-bold px-3 py-1 rounded-full">
                  Brand: {product.brand}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 leading-tight">
              {product.name}
            </h1>

            {/* Rating & Stock */}
            <div className="flex items-center gap-4 mt-3">
              {product.reviewCount > 0 && (
                <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-lg">
                  <FiStar className="fill-amber-400 text-amber-400 text-sm" />
                  <span className="text-xs font-extrabold text-slate-900">{product.averageRating}</span>
                  <span className="text-xs text-slate-500 font-medium">({product.reviewCount} reviews)</span>
                </div>
              )}

              <div className="text-xs font-semibold">
                {isAvailable ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 font-bold">
                    <FiCheckCircle /> In Stock ({currentStock} available)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100 font-extrabold">
                    <FiAlertCircle /> Not Available
                  </span>
                )}
              </div>
            </div>

            {/* Pricing Box */}
            <div className="my-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-baseline gap-3">
              <span className="font-heading font-black text-3xl sm:text-4xl text-slate-900">
                ₹{currentPrice.toLocaleString("en-IN")}
              </span>
              {isDiscounted && (
                <>
                  <span className="text-base text-slate-400 line-through font-semibold">
                    ₹{originalPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                    Save ₹{(originalPrice - currentPrice).toLocaleString("en-IN")}
                  </span>
                </>
              )}
            </div>

            {/* Variant Selector (Size for Clothes, Model for Mobile/Electronics) */}
            {product.variantType && product.variantType !== "none" && product.variants && product.variants.length > 0 && (
              <div className="mb-6 p-4 bg-white rounded-2xl border border-slate-200 space-y-2.5">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Select {product.variantType === "size" ? "Clothing Size" : "Model Variant"}:
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v, idx) => {
                    const isSelected = selectedVariant?.name === v.name;
                    const isVariantInStock = v.stock > 0;
                    const vDiscounted = v.discountPrice > 0 && v.discountPrice < v.price;
                    const vEffectivePrice = vDiscounted ? v.discountPrice : v.price;

                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedVariant(v)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
                          isSelected
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-200"
                            : isVariantInStock
                            ? "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"
                            : "bg-rose-50 text-rose-500 border-rose-200 line-through opacity-70"
                        }`}
                      >
                        <span>{v.name}</span>
                        <div className="flex items-baseline gap-1 font-mono text-[11px] font-extrabold">
                          <span>₹{vEffectivePrice.toLocaleString("en-IN")}</span>
                          {vDiscounted && (
                            <span className={isSelected ? "text-indigo-200 line-through font-normal text-[10px]" : "text-slate-400 line-through font-normal text-[10px]"}>
                              ₹{v.price.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                        {!isVariantInStock && <span className="text-[10px] text-rose-600 font-bold">(Not Available)</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Vendor Store Card */}
            {product.seller && (
              <div className="p-3.5 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-lg">
                    <FiBriefcase />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{product.seller.storeName || "Official Seller"}</p>
                    <p className="text-[11px] text-slate-500 font-medium">Verified Marketplace Vendor</p>
                  </div>
                </div>
              </div>
            )}

            {/* Quantity Selector & Action Buttons */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Quantity:</span>
                <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-white rounded-lg transition-colors"
                  >
                    <FiMinus />
                  </button>
                  <span className="w-10 text-center font-bold text-slate-900 text-sm">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(currentStock || 99, q + 1))}
                    className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-white rounded-lg transition-colors"
                  >
                    <FiPlus />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleAddToCart}
                  disabled={!isAvailable}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-2xl shadow-lg shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
                >
                  <FiShoppingCart className="text-lg" /> {isAvailable ? "Add to Cart" : "Not Available"}
                </button>
                <button
                  onClick={handleToggleWishlist}
                  className={`px-4 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-2 ${
                    isWishlisted
                      ? "bg-rose-50 border-rose-200 text-rose-600 font-bold"
                      : "bg-slate-100 border-slate-200 text-slate-700 hover:text-rose-600 hover:bg-rose-50 font-medium"
                  }`}
                  title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                >
                  <FiHeart className={`text-xl ${isWishlisted ? "fill-current text-rose-600" : ""}`} />
                  <span className="text-xs">{isWishlisted ? "In Wishlist" : "Add to Wishlist"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Trust Guarantees */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 text-center">
            <div className="space-y-1">
              <FiTruck className="text-indigo-600 text-xl mx-auto" />
              <p className="text-[11px] font-bold text-slate-800">Fast Shipping</p>
            </div>
            <div className="space-y-1">
              <FiShield className="text-emerald-600 text-xl mx-auto" />
              <p className="text-[11px] font-bold text-slate-800">100% Genuine</p>
            </div>
            <div className="space-y-1">
              <FiRotateCcw className="text-purple-600 text-xl mx-auto" />
              <p className="text-[11px] font-bold text-slate-800">7 Days Return</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Section: Description & Specs */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-3">
          <button
            onClick={() => setActiveTab("description")}
            className={`font-heading font-extrabold text-base pb-3 border-b-2 transition-all cursor-pointer ${
              activeTab === "description"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Product Description
          </button>
          <button
            onClick={() => setActiveTab("specifications")}
            className={`font-heading font-extrabold text-base pb-3 border-b-2 transition-all cursor-pointer ${
              activeTab === "specifications"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Specifications & Tags
          </button>
          <button
            onClick={() => setActiveTab("reviews")}
            className={`font-heading font-extrabold text-base pb-3 border-b-2 transition-all cursor-pointer ${
              activeTab === "reviews"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Customer Reviews ({product.reviewCount || 0})
          </button>
        </div>

        {activeTab === "description" && (
          <div className="prose max-w-none text-slate-600 text-sm leading-relaxed whitespace-pre-line">
            {product.description}
          </div>
        )}

        {activeTab === "specifications" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 flex justify-between">
              <span className="text-slate-400 font-semibold">SKU</span>
              <span className="font-bold text-slate-800 font-mono">{product.sku || "N/A"}</span>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 flex justify-between">
              <span className="text-slate-400 font-semibold">Weight</span>
              <span className="font-bold text-slate-800">{product.weight ? `${product.weight}g` : "N/A"}</span>
            </div>
            {product.tags && product.tags.length > 0 && (
              <div className="sm:col-span-2 p-3.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-2 flex-wrap">
                <span className="text-slate-400 font-semibold mr-2">Tags:</span>
                {product.tags.map((tag) => (
                  <span key={tag} className="px-2.5 py-0.5 bg-white text-indigo-600 font-bold rounded-lg border border-slate-200">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "reviews" && (
          <ReviewList
            productId={product._id}
            averageRating={product.averageRating || 0}
            reviewCount={product.reviewCount || 0}
          />
        )}
      </div>

      {/* Related Products Slider / Grid */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div className="space-y-6 pt-4">
          <h2 className="font-heading font-extrabold text-2xl text-slate-900">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts
              .filter((p) => p._id !== product._id)
              .slice(0, 4)
              .map((relProduct) => (
                <ProductCard key={relProduct._id} product={relProduct} />
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetailsPage;
