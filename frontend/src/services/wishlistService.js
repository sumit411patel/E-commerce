/**
 * @file wishlistService.js
 * @description API service for Wishlist endpoints.
 */

import api from "./api";

const wishlistService = {
  getWishlist: async () => {
    const response = await api.get("/wishlist");
    return response.data;
  },

  addToWishlist: async (productId, variantName = null) => {
    const response = await api.post("/wishlist", { productId, variantName });
    return response.data;
  },

  removeFromWishlist: async (productId, variantName = null) => {
    const response = await api.delete(`/wishlist/${productId}`, {
      params: { variantName },
    });
    return response.data;
  },

  moveToCart: async (productId, variantName = null) => {
    const response = await api.post(`/wishlist/${productId}/move-to-cart`, { variantName });
    return response.data;
  },
};

export default wishlistService;
