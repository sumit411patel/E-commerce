/**
 * @file reportsService.js
 * @description API service for Admin Sales Reports & Visual Analytics endpoints.
 */

import api from "./api";

const reportsService = {
  getMonthlyRevenue: async (year) => {
    const response = await api.get("/reports/monthly-revenue", { params: { year } });
    return response.data;
  },

  getTopProducts: async () => {
    const response = await api.get("/reports/top-products");
    return response.data;
  },

  getOrderStatusDistribution: async () => {
    const response = await api.get("/reports/order-status-distribution");
    return response.data;
  },
};

export default reportsService;
