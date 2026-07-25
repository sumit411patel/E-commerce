/**
 * @file WishlistPage.jsx
 * @description Customer Wishlist Page — view saved items, remove items, or move items to cart.
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchWishlist, removeFromWishlist, moveToCart } from "../../redux/slices/wishlistSlice";
import { fetchCart } from "../../redux/slices/cartSlice";
import { toast } from "react-hot-toast";
import { FiHeart, FiTrash2, FiShoppingCart, FiArrowRight, FiCheckCircle, FiAlertCircle } from "react-icons/fi";

const WishlistPage = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { wishlist, loading } = useSelector((state) => state.wishlist);

  const [guestWishlist, setGuestWishlist] = useState([]);

  const isCustomer = isAuthenticated && user?.role === "customer";

  const loadGuestWishlist = () => {
    const gw = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
    setGuestWishlist(gw);
  };

  useEffect(() => {
    if (isCustomer) {
      dispatch(fetchWishlist());
      const interval = setInterval(() => {
        dispatch(fetchWishlist());
      }, 30000);
      return () => clearInterval(interval);
    } else {
      loadGuestWishlist();
      const interval = setInterval(() => {
        loadGuestWishlist();
      }, 30000);
      window.addEventListener("guestWishlistUpdated", loadGuestWishlist);
      window.addEventListener("storage", loadGuestWishlist);
      return () => {
        clearInterval(interval);
        window.removeEventListener("guestWishlistUpdated", loadGuestWishlist);
        window.removeEventListener("storage", loadGuestWishlist);
      };
    }
  }, [dispatch, isCustomer]);

  const handleRemove = async (productId, variantName) => {
    if (!isCustomer) {
      const gw = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
      const updated = gw.filter(
        (item) =>
          !((typeof item === "object" ? item.productId : item) === productId &&
            (typeof item === "object" ? item.variantName : null) === (variantName || null))
      );
      localStorage.setItem("guest_wishlist", JSON.stringify(updated));
      setGuestWishlist(updated);
      window.dispatchEvent(new Event("guestWishlistUpdated"));
      toast.success("Item removed from Wishlist.");
      return;
    }

    const res = await dispatch(removeFromWishlist({ productId, variantName }));
    if (removeFromWishlist.fulfilled.match(res)) {
      toast.success("Item removed from Wishlist.");
    }
  };

  const handleMoveToCart = async (productId, variantName, productName, productObj) => {
    if (!isCustomer) {
      const gc = JSON.parse(localStorage.getItem("guest_cart") || "[]");
      const existingIdx = gc.findIndex(
        (item) => item.productId === productId && (item.variantName || null) === (variantName || null)
      );
      if (existingIdx > -1) {
        gc[existingIdx].quantity += 1;
      } else {
        gc.push({ productId, quantity: 1, variantName: variantName || null, product: productObj });
      }
      localStorage.setItem("guest_cart", JSON.stringify(gc));
      window.dispatchEvent(new Event("guestCartUpdated"));

      // Remove from guest wishlist
      handleRemove(productId, variantName);
      toast.success(`Moved "${productName}${variantName ? ` (${variantName})` : ""}" to Cart!`);
      return;
    }

    const res = await dispatch(moveToCart({ productId, variantName }));
    if (moveToCart.fulfilled.match(res)) {
      toast.success(`Moved "${productName}${variantName ? ` (${variantName})` : ""}" to Cart!`);
      dispatch(fetchCart());
      dispatch(fetchWishlist());
    } else {
      toast.error(res.payload || "Could not move to cart.");
    }
  };

  const rawItems = isCustomer
    ? wishlist?.products || []
    : guestWishlist.map((gwItem) => {
        if (typeof gwItem === "string") {
          return { product: { _id: gwItem, name: "Saved Item", price: 0 }, variantName: null };
        }
        return { product: gwItem.product, variantName: gwItem.variantName };
      });

  const items = rawItems.filter(
    (item) => item?.product && typeof item.product === "object" && item.product.name
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-rose-950 to-slate-900 text-white p-8 rounded-3xl shadow-xl border border-rose-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-400 text-xs font-extrabold uppercase tracking-widest mb-1">
            <FiHeart /> Delivery Wishlist
          </div>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
            My Wishlist ({items.length})
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1">
            Saved items for later purchase or price drops
          </p>
        </div>
      </div>

      {/* Wishlist Items Grid */}
      {loading && isCustomer ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
          <div className="spinner mx-auto mb-3"></div>
          <p className="text-slate-500 font-medium text-sm">Loading wishlist items...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100 space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-3xl mx-auto">
            <FiHeart />
          </div>
          <h2 className="font-heading font-extrabold text-xl text-slate-800">Your Wishlist is Empty</h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Explore our product catalog and click the heart icon on any product to save it here.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-2xl shadow-lg shadow-indigo-200 transition-all"
          >
            Explore Catalog <FiArrowRight />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item, idx) => {
            const product = item.product;
            if (!product || !product.name) return null;
            const variantName = item.variantName;

            let price = product.discountPrice > 0 ? product.discountPrice : product.price;
            let stock = product.stock;

            if (variantName && product.variants && product.variants.length > 0) {
              const vDoc = product.variants.find((v) => v.name === variantName);
              if (vDoc) {
                price = vDoc.price;
                stock = vDoc.stock;
              }
            }

            const isDiscounted = !variantName && product.discountPrice > 0 && product.discountPrice < product.price;

            return (
              <div key={item._id || `${product._id}_${variantName}_${idx}`} className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between group relative">
                
                {/* Remove Button */}
                <button
                  onClick={() => handleRemove(product._id, variantName)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors z-10 cursor-pointer"
                  title="Remove from Wishlist"
                >
                  <FiTrash2 className="text-sm" />
                </button>

                {/* Image */}
                <div className="w-full h-48 rounded-2xl bg-slate-50/70 border border-slate-100 overflow-hidden mb-3 flex items-center justify-center p-2">
                  <Link to={`/product/${product._id}`} className="w-full h-full flex items-center justify-center">
                    {product.thumbnail || product.images?.[0]?.url ? (
                      <img src={product.thumbnail || product.images[0].url} alt={product.name} className="w-full h-full object-contain group-hover:scale-105 transition-transform" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300 text-3xl">🛒</div>
                    )}
                  </Link>
                </div>

                {/* Info */}
                <div className="space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                        {product.category?.name || "General"}
                      </span>
                      {variantName && (
                        <span className="text-[10px] font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-100">
                          Variant: {variantName}
                        </span>
                      )}
                    </div>

                    <Link to={`/product/${product._id}`}>
                      <h3 className="font-heading font-extrabold text-slate-900 text-sm hover:text-indigo-600 transition-colors line-clamp-2 mt-1">
                        {product.name}
                      </h3>
                    </Link>
                  </div>

                  {/* Price & Stock */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-heading font-black text-lg text-slate-900">
                        ₹{price?.toLocaleString("en-IN")}
                      </span>
                      {isDiscounted && (
                        <span className="text-xs text-slate-400 line-through">
                          ₹{product.price.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px]">
                      {stock > 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                          <FiCheckCircle /> In Stock ({stock} available)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                          <FiAlertCircle /> Out of Stock
                        </span>
                      )}
                    </div>

                    {/* Move to Cart Button */}
                    <button
                      onClick={() => handleMoveToCart(product._id, variantName, product.name, product)}
                      disabled={stock <= 0}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-200 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <FiShoppingCart /> Move to Cart
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default WishlistPage;
