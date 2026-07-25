/**
 * @file analyticsService.js
 * @description API service for Dashboard & Analytics endpoints.
 */

import api from "./api";

const analyticsService = {
  getVendorAnalytics: async () => {
    const response = await api.get("/analytics/vendor");
    return response.data;
  },

  getAdminAnalytics: async () => {
    const response = await api.get("/analytics/admin");
    return response.data;
  },

  getCustomerAnalytics: async () => {
    const response = await api.get("/analytics/customer");
    return response.data;
  },
};

export default analyticsService;
