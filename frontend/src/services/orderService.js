/**
 * @file orderService.js
 * @description API service for Order endpoints.
 */

import api from "./api";

const orderService = {
  // Customer: Get my orders
  getMyOrders: async (params = {}) => {
    const response = await api.get("/orders/my-orders", { params });
    return response.data;
  },

  // Get order by ID
  getOrderById: async (id) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  // Customer: Cancel order
  cancelOrder: async (id, reason) => {
    const response = await api.patch(`/orders/${id}/cancel`, { reason });
    return response.data;
  },

  // Vendor: Get vendor's store orders
  getVendorOrders: async (params = {}) => {
    const response = await api.get("/orders/vendor-orders", { params });
    return response.data;
  },

  // Vendor: Update vendor item status
  updateVendorItemStatus: async (orderId, itemId, itemStatus) => {
    const response = await api.patch(`/orders/${orderId}/item-status`, { itemId, itemStatus });
    return response.data;
  },

  // Admin: Get all platform orders
  getAllOrdersAdmin: async (params = {}) => {
    const response = await api.get("/orders/admin-all", { params });
    return response.data;
  },

  // Admin: Update overall order status & tracking number
  updateOrderStatusAdmin: async (id, payload) => {
    const response = await api.patch(`/orders/${id}/admin-status`, payload);
    return response.data;
  },
};

export default orderService;
