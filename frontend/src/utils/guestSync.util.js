/**
 * @file guestSync.util.js
 * @description Syncs guest cart and wishlist items from localStorage to DB upon customer login,
 * or destroys localStorage cart/wishlist if Admin or Salesperson logs in.
 */

import cartService from "../services/cartService";
import wishlistService from "../services/wishlistService";

export const syncGuestItems = async (userRole = "customer") => {
  try {
    if (userRole === "admin" || userRole === "salesperson") {
      // Destroy localStorage cart and wishlist for Admin or Salesperson
      localStorage.removeItem("guest_cart");
      localStorage.removeItem("cart");
      localStorage.removeItem("guest_wishlist");
      localStorage.removeItem("wishlist");
      return;
    }

    // Normal Customer Login Sync
    const guestCart = JSON.parse(localStorage.getItem("guest_cart") || localStorage.getItem("cart") || "[]");
    if (Array.isArray(guestCart) && guestCart.length > 0) {
      for (const item of guestCart) {
        if (item.productId || item.product) {
          const pid = item.productId || (typeof item.product === "object" ? item.product._id : item.product);
          await cartService.addToCart(pid, item.quantity || 1, item.variantName || null);
        }
      }
      localStorage.removeItem("guest_cart");
      localStorage.removeItem("cart");
    }

    const guestWishlist = JSON.parse(localStorage.getItem("guest_wishlist") || localStorage.getItem("wishlist") || "[]");
    if (Array.isArray(guestWishlist) && guestWishlist.length > 0) {
      for (const item of guestWishlist) {
        const pid = typeof item === "object" ? (item.productId || item._id || item.product?._id || item.product) : item;
        const vName = typeof item === "object" ? (item.variantName || null) : null;
        if (pid) {
          await wishlistService.addToWishlist(pid, vName);
        }
      }
      localStorage.removeItem("guest_wishlist");
      localStorage.removeItem("wishlist");
    }
  } catch (err) {
    console.error("Guest sync error:", err);
  }
};
