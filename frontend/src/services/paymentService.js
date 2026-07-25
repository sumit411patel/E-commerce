/**
 * @file paymentService.js
 * @description API service for Razorpay Order Creation & Payment Verification.
 */

import api from "./api";

const paymentService = {
  createRazorpayOrder: async () => {
    const response = await api.post("/payments/create-razorpay-order");
    return response.data;
  },

  verifyAndCreateOrder: async (paymentData) => {
    const response = await api.post("/payments/verify-and-create-order", paymentData);
    return response.data;
  },
};

export default paymentService;
