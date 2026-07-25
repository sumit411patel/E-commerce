/**
 * @file categoryService.js
 * @description API service for Category endpoints.
 */

import api from "./api";

const categoryService = {
  // Fetch categories (supports mode='tree' or mode='flat', and search)
  getCategories: async (params = {}) => {
    const response = await api.get("/categories", { params });
    return response.data;
  },

  // Fetch category by ID
  getCategoryById: async (id) => {
    const response = await api.get(`/categories/${id}`);
    return response.data;
  },

  // Create Category (supports FormData for image upload)
  createCategory: async (formData) => {
    const response = await api.post("/categories", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  // Update Category (supports FormData for image upload)
  updateCategory: async (id, formData) => {
    const response = await api.put(`/categories/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  // Toggle Category Status (Hide/Restore)
  toggleStatus: async (id) => {
    const response = await api.patch(`/categories/${id}/toggle-status`);
    return response.data;
  },

  // Delete Category
  deleteCategory: async (id) => {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
  },
};

export default categoryService;
