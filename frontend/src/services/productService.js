/**
 * @file productService.js
 * @description API service for Product endpoints.
 */

import api from "./api";

const productService = {
  // Get all products (with query params)
  getProducts: async (params = {}) => {
    const response = await api.get("/products", { params });
    return response.data;
  },

  // Get vendor's own products
  getMyProducts: async (params = {}) => {
    const response = await api.get("/products", {
      params: { ...params, myProducts: "true" },
    });
    return response.data;
  },

  // Get product by ID or Slug
  getProductById: async (id) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  // Create Product (supports FormData with multiple images)
  createProduct: async (formData) => {
    const response = await api.post("/products", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  // Update Product (supports FormData)
  updateProduct: async (id, formData) => {
    const response = await api.put(`/products/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  // Delete Product
  deleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
  },

  // Delete single image from product
  deleteProductImage: async (productId, publicId) => {
    const response = await api.delete(`/products/${productId}/images/${encodeURIComponent(publicId)}`);
    return response.data;
  },

  // Set primary thumbnail image
  setPrimaryImage: async (productId, publicId) => {
    const response = await api.patch(`/products/${productId}/primary-image`, { publicId });
    return response.data;
  },

  // Admin: Approve product
  approveProduct: async (id) => {
    const response = await api.patch(`/products/${id}/approve`);
    return response.data;
  },

  // Admin: Reject product with reason
  rejectProduct: async (id, reason) => {
    const response = await api.patch(`/products/${id}/reject`, { reason });
    return response.data;
  },

  // Admin: Toggle hide/restore product
  toggleHideProduct: async (id) => {
    const response = await api.patch(`/products/${id}/toggle-hide`);
    return response.data;
  },

  // Admin: Toggle featured product
  toggleFeaturedProduct: async (id) => {
    const response = await api.patch(`/products/${id}/toggle-featured`);
    return response.data;
  },
};

export default productService;
