/**
 * @file cartService.js
 * @description API service for Cart endpoints.
 */

import api from "./api";

const cartService = {
  getCart: async () => {
    const response = await api.get("/cart");
    return response.data;
  },

  addToCart: async (productId, quantity = 1, variantName = null) => {
    const response = await api.post("/cart", { productId, quantity, ...(variantName ? { variantName } : {}) });
    return response.data;
  },

  updateQuantity: async (productId, quantity, variantName = null) => {
    const response = await api.patch(`/cart/items/${productId}`, { quantity, variantName });
    return response.data;
  },

  removeFromCart: async (productId, variantName = null) => {
    const response = await api.delete(`/cart/items/${productId}`, { params: { variantName } });
    return response.data;
  },

  clearCart: async () => {
    const response = await api.delete("/cart");
    return response.data;
  },
};

export default cartService;
