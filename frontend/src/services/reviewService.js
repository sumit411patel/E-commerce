/**
 * @file reviewService.js
 * @description API service for Product Review endpoints.
 */

import api from "./api";

const reviewService = {
  getProductReviews: async (productId, params = {}) => {
    const response = await api.get(`/reviews/product/${productId}`, { params });
    return response.data;
  },

  createReview: async (reviewData) => {
    const response = await api.post("/reviews", reviewData);
    return response.data;
  },

  updateReview: async (id, reviewData) => {
    const response = await api.put(`/reviews/${id}`, reviewData);
    return response.data;
  },

  deleteReview: async (id) => {
    const response = await api.delete(`/reviews/${id}`);
    return response.data;
  },

  upvoteReview: async (id) => {
    const response = await api.patch(`/reviews/${id}/helpful`);
    return response.data;
  },
};

export default reviewService;
