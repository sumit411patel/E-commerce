/**
 * @file ProductCard.jsx
 * @description Reusable modern Product Card component with variant/size selector, live pricing/stock, wishlist toggle, and dynamic quantity box when added to cart.
 */

import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { addToWishlist, removeFromWishlist } from "../../redux/slices/wishlistSlice";
import { addToCart, updateCartItemQuantity, removeFromCart } from "../../redux/slices/cartSlice";
import { FiHeart, FiStar, FiShoppingCart, FiEye, FiPlus, FiMinus } from "react-icons/fi";
import { toast } from "react-hot-toast";

const ProductCard = ({ product, viewMode = "grid" }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { cart } = useSelector((state) => state.cart);
  const { wishlist } = useSelector((state) => state.wishlist);

  const [selectedVariant, setSelectedVariant] = useState(null);
  const [guestCart, setGuestCart] = useState([]);
  const [guestWishlist, setGuestWishlist] = useState([]);

  useEffect(() => {
    if (product?.variants && product.variants.length > 0 && product.variantType && product.variantType !== "none") {
      setSelectedVariant(product.variants[0]);
    } else {
      setSelectedVariant(null);
    }
  }, [product]);

  // Sync guest cart & wishlist state from localStorage
  useEffect(() => {
    const syncGuestData = () => {
      if (!isAuthenticated || !user) {
        const gc = JSON.parse(localStorage.getItem("guest_cart") || "[]");
        const gw = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
        setGuestCart(gc);
        setGuestWishlist(gw);
      }
    };
    syncGuestData();
    window.addEventListener("guestCartUpdated", syncGuestData);
    window.addEventListener("guestWishlistUpdated", syncGuestData);
    window.addEventListener("storage", syncGuestData);
    return () => {
      window.removeEventListener("guestCartUpdated", syncGuestData);
      window.removeEventListener("guestWishlistUpdated", syncGuestData);
      window.removeEventListener("storage", syncGuestData);
    };
  }, [isAuthenticated, user]);

  if (!product) return null;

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

  // Determine current quantity in cart for this specific product & variant
  const currentCartItem = isCustomer
    ? cart?.items?.find(
        (item) =>
          (item.product?._id === product._id || item.product === product._id) &&
          (item.variantName || null) === currentVariantName
      )
    : guestCart.find(
        (item) =>
          item.productId === product._id && (item.variantName || null) === currentVariantName
      );

  const cartQuantity = currentCartItem ? currentCartItem.quantity : 0;

  const isVariantDiscounted = selectedVariant && selectedVariant.discountPrice > 0 && selectedVariant.discountPrice < selectedVariant.price;
  const isDiscounted = selectedVariant ? isVariantDiscounted : (product.discountPrice > 0 && product.discountPrice < product.price);

  const currentPrice = selectedVariant
    ? (isVariantDiscounted ? selectedVariant.discountPrice : selectedVariant.price)
    : (isDiscounted ? product.discountPrice : product.price);

  const originalPrice = selectedVariant ? selectedVariant.price : product.price;
  const currentStock = selectedVariant ? selectedVariant.stock : product.stock;
  const isAvailable = currentStock > 0;

  const discountPercent = isDiscounted
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  const hasVariants = product.variantType && product.variantType !== "none" && product.variants && product.variants.length > 0;

  const handleWishlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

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
        toast.error(res.payload || "Could not add to wishlist.");
      }
    }
  };

  const handleCartClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      const gc = JSON.parse(localStorage.getItem("guest_cart") || "[]");
      const existingIdx = gc.findIndex(
        (item) => item.productId === product._id && item.variantName === currentVariantName
      );
      if (existingIdx > -1) {
        gc[existingIdx].quantity += 1;
      } else {
        gc.push({ productId: product._id, quantity: 1, variantName: currentVariantName, product });
      }
      localStorage.setItem("guest_cart", JSON.stringify(gc));
      window.dispatchEvent(new Event("guestCartUpdated"));
      toast.success(`Added "${product.name}${currentVariantName ? ` (${currentVariantName})` : ""}" to Cart!`);
      return;
    }
    if (user?.role !== "customer") {
      toast.error("Only Customer accounts can add items to cart.");
      return;
    }
    const res = await dispatch(addToCart({ productId: product._id, quantity: 1, variantName: currentVariantName }));
    if (addToCart.fulfilled.match(res)) {
      toast.success(`Added "${product.name}${currentVariantName ? ` (${currentVariantName})` : ""}" to Cart!`);
    } else {
      toast.error(res.payload || "Could not add to cart.");
    }
  };

  const handleIncrement = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (cartQuantity >= currentStock) {
      toast.error(`Only ${currentStock} units available in stock.`);
      return;
    }

    if (!isAuthenticated) {
      const gc = JSON.parse(localStorage.getItem("guest_cart") || "[]");
      const idx = gc.findIndex(
        (item) => item.productId === product._id && item.variantName === currentVariantName
      );
      if (idx > -1) {
        gc[idx].quantity += 1;
      } else {
        gc.push({ productId: product._id, quantity: 1, variantName: currentVariantName, product });
      }
      localStorage.setItem("guest_cart", JSON.stringify(gc));
      window.dispatchEvent(new Event("guestCartUpdated"));
      return;
    }

    if (user?.role !== "customer") {
      toast.error("Only customer accounts can add to cart.");
      return;
    }

    await dispatch(
      updateCartItemQuantity({
        productId: product._id,
        quantity: cartQuantity + 1,
        variantName: currentVariantName,
      })
    );
  };

  const handleDecrement = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (cartQuantity <= 1) {
      if (!isAuthenticated) {
        const gc = JSON.parse(localStorage.getItem("guest_cart") || "[]");
        const updated = gc.filter(
          (item) => !(item.productId === product._id && item.variantName === currentVariantName)
        );
        localStorage.setItem("guest_cart", JSON.stringify(updated));
        window.dispatchEvent(new Event("guestCartUpdated"));
        toast.success(`Removed "${product.name}" from cart.`);
        return;
      }

      const res = await dispatch(
        removeFromCart({
          productId: product._id,
          variantName: currentVariantName,
        })
      );
      if (removeFromCart.fulfilled.match(res)) {
        toast.success(`Removed "${product.name}" from cart.`);
      }
      return;
    }

    if (!isAuthenticated) {
      const gc = JSON.parse(localStorage.getItem("guest_cart") || "[]");
      const idx = gc.findIndex(
        (item) => item.productId === product._id && item.variantName === currentVariantName
      );
      if (idx > -1) {
        gc[idx].quantity -= 1;
      }
      localStorage.setItem("guest_cart", JSON.stringify(gc));
      window.dispatchEvent(new Event("guestCartUpdated"));
      return;
    }

    await dispatch(
      updateCartItemQuantity({
        productId: product._id,
        quantity: cartQuantity - 1,
        variantName: currentVariantName,
      })
    );
  };

  // Render Action Button: Quantity Box if cartQuantity > 0, else Cart Icon Button
  const renderCartAction = () => {
    if (cartQuantity > 0) {
      return (
        <div
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="flex items-center bg-indigo-600 text-white rounded-xl p-1 shadow-md shadow-indigo-200"
        >
          <button
            type="button"
            onClick={handleDecrement}
            className="w-7 h-7 flex items-center justify-center hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
            title="Decrease quantity"
          >
            <FiMinus className="text-xs" />
          </button>
          <span className="w-7 text-center font-extrabold text-xs font-mono">{cartQuantity}</span>
          <button
            type="button"
            onClick={handleIncrement}
            className="w-7 h-7 flex items-center justify-center hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
            title="Increase quantity"
          >
            <FiPlus className="text-xs" />
          </button>
        </div>
      );
    }

    return (
      <button
        onClick={handleCartClick}
        disabled={!isAvailable}
        className={`p-2.5 rounded-xl text-white shadow-md transition-all ${
          isAvailable
            ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200 cursor-pointer hover:scale-105"
            : "bg-slate-300 cursor-not-allowed opacity-60"
        }`}
        title={isAvailable ? `Add ${currentVariantName ? currentVariantName : "to Cart"}` : "Not Available"}
      >
        <FiShoppingCart className="text-base" />
      </button>
    );
  };

  if (viewMode === "list") {
    return (
      <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row gap-5 group">
        {/* Image */}
        <div className="relative w-full sm:w-48 h-48 rounded-2xl bg-slate-50 border border-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center p-2">
          {product.thumbnail ? (
            <img
              src={product.thumbnail}
              alt={product.name}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 text-3xl">🛒</div>
          )}

          {isDiscounted && (
            <span className="absolute top-3 left-3 bg-rose-600 text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shadow-sm">
              -{discountPercent}% OFF
            </span>
          )}

          <button
            onClick={handleWishlistClick}
            className={`absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md transition-colors cursor-pointer ${
              isWishlisted ? "text-rose-600 bg-rose-50 border border-rose-200" : "text-slate-600 hover:text-rose-600"
            }`}
            title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
          >
            <FiHeart className={`text-sm ${isWishlisted ? "fill-current text-rose-600" : ""}`} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col justify-between py-1">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                {product.category?.name || "General"}
              </span>
              {product.seller?.storeName && (
                <span className="text-xs text-slate-400 font-medium">
                  By {product.seller.storeName}
                </span>
              )}
            </div>

            <Link to={`/product/${product._id}`}>
              <h3 className="font-heading font-extrabold text-slate-900 text-lg hover:text-indigo-600 transition-colors line-clamp-1">
                {product.name}
              </h3>
            </Link>

            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
              {product.description}
            </p>

            {/* Variant selector for List View */}
            {hasVariants && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {product.variantType === "size" ? "Size:" : "Model:"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.variants.map((v, idx) => {
                    const isSelected = selectedVariant?.name === v.name;
                    const isVariantInStock = v.stock > 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedVariant(v);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
                          isSelected
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                            : isVariantInStock
                            ? "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            : "bg-rose-50 text-rose-400 border-rose-100 line-through opacity-60"
                        }`}
                      >
                        {v.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 mt-4 pt-3 border-t border-slate-100">
            <div>
              {product.reviewCount > 0 && (
                <div className="flex items-center gap-1 text-amber-400 text-xs font-bold mb-1">
                  <FiStar className="fill-amber-400 text-amber-400" />
                  <span className="text-slate-800">{product.averageRating}</span>
                  <span className="text-slate-400 font-normal">({product.reviewCount})</span>
                </div>
              )}
              <div className="flex items-baseline gap-2">
                <span className="font-heading font-black text-xl text-slate-900">
                  ₹{currentPrice.toLocaleString("en-IN")}
                </span>
                {isDiscounted && (
                  <span className="text-xs text-slate-400 line-through">
                    ₹{originalPrice.toLocaleString("en-IN")}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/product/${product._id}`}
                className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors"
                title="View Details"
              >
                <FiEye className="text-lg" />
              </Link>
              {renderCartAction()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group relative fade-in h-full">
      
      {/* Top Image Container */}
      <div className="relative w-full h-52 rounded-2xl bg-slate-50/70 border border-slate-100/80 overflow-hidden mb-4 flex items-center justify-center p-2 flex-shrink-0">
        <Link to={`/product/${product._id}`} className="w-full h-full flex items-center justify-center">
          {product.thumbnail ? (
            <img
              src={product.thumbnail}
              alt={product.name}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 text-4xl">🛒</div>
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {!isAvailable && (
            <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-md uppercase">
              Not Available
            </span>
          )}
          {isAvailable && isDiscounted && (
            <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-md">
              -{discountPercent}% OFF
            </span>
          )}
          {product.isFeatured && (
            <span className="bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-md">
              ⭐ FEATURED
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleWishlistClick}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md hover:scale-110 transition-all z-10 cursor-pointer ${
            isWishlisted ? "text-rose-600 bg-rose-50 border border-rose-200" : "text-slate-600 hover:text-rose-600"
          }`}
          title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
        >
          <FiHeart className={`text-base ${isWishlisted ? "fill-current text-rose-600" : ""}`} />
        </button>
      </div>

      {/* Product Content */}
      <div className="flex-1 flex flex-col justify-between space-y-2">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between text-xs mb-1.5 min-h-[22px]">
            <span className="font-semibold text-indigo-600 bg-indigo-50/80 px-2.5 py-0.5 rounded-full">
              {product.category?.name || "General"}
            </span>
            {product.reviewCount > 0 && (
              <div className="flex items-center gap-1 font-bold text-slate-800">
                <FiStar className="fill-amber-400 text-amber-400 text-xs" />
                <span>{product.averageRating}</span>
              </div>
            )}
          </div>

          {/* Title */}
          <Link to={`/product/${product._id}`}>
            <h3 className="font-heading font-extrabold text-slate-900 text-base leading-snug hover:text-indigo-600 transition-colors line-clamp-2 min-h-[44px] flex items-center">
              {product.name}
            </h3>
          </Link>

          {/* Vendor */}
          {product.seller?.storeName && (
            <p className="text-[11px] text-slate-400 font-medium truncate mt-1">
              Sold by <span className="text-slate-600 font-semibold">{product.seller.storeName}</span>
            </p>
          )}

          {/* Variant Selector for Grid View */}
          {hasVariants ? (
            <div className="mt-2.5 pt-2 border-t border-slate-100/80 min-h-[50px]">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Select {product.variantType === "size" ? "Size" : "Model"}:
              </span>
              <div className="flex flex-wrap gap-1">
                {product.variants.map((v, idx) => {
                  const isSelected = selectedVariant?.name === v.name;
                  const isVariantInStock = v.stock > 0;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedVariant(v);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all border ${
                        isSelected
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : isVariantInStock
                          ? "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          : "bg-rose-50 text-rose-400 border-rose-100 line-through opacity-60"
                      }`}
                      title={`${v.name} - ₹${v.price}${!isVariantInStock ? " (Out of Stock)" : ""}`}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="min-h-[50px]"></div>
          )}
        </div>

        {/* Bottom Price & Add to Cart Action */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
          <div>
            <span className="block font-heading font-black text-lg text-slate-900 leading-none">
              ₹{currentPrice.toLocaleString("en-IN")}
            </span>
            {isDiscounted && (
              <span className="text-xs text-slate-400 line-through font-medium">
                ₹{originalPrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          {renderCartAction()}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
