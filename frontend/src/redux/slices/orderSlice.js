/**
 * @file orderSlice.js
 * @description Redux Toolkit slice for Order management across Customer, Vendor, and Admin roles.
 */

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import orderService from "../../services/orderService";

const initialState = {
  myOrders: [],
  vendorOrders: [],
  adminOrders: [],
  selectedOrder: null,
  pagination: null,
  loading: false,
  error: null,
};

export const fetchMyOrders = createAsyncThunk(
  "orders/fetchMyOrders",
  async (params, { rejectWithValue }) => {
    try {
      const data = await orderService.getMyOrders(params);
      return { orders: data.data.orders, pagination: data.pagination };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch orders.");
    }
  }
);

export const fetchVendorOrders = createAsyncThunk(
  "orders/fetchVendorOrders",
  async (params, { rejectWithValue }) => {
    try {
      const data = await orderService.getVendorOrders(params);
      return { orders: data.data.orders, pagination: data.pagination };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch vendor orders.");
    }
  }
);

export const fetchAllOrdersAdmin = createAsyncThunk(
  "orders/fetchAllAdmin",
  async (params, { rejectWithValue }) => {
    try {
      const data = await orderService.getAllOrdersAdmin(params);
      return { orders: data.data.orders, pagination: data.pagination };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch platform orders.");
    }
  }
);

export const cancelOrder = createAsyncThunk(
  "orders/cancel",
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      const data = await orderService.cancelOrder(id, reason);
      return data.data.order;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to cancel order.");
    }
  }
);

export const updateVendorItemStatus = createAsyncThunk(
  "orders/updateVendorItemStatus",
  async ({ orderId, itemId, itemStatus }, { rejectWithValue }) => {
    try {
      const data = await orderService.updateVendorItemStatus(orderId, itemId, itemStatus);
      return data.data.order;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to update item status.");
    }
  }
);

export const updateOrderStatusAdmin = createAsyncThunk(
  "orders/updateStatusAdmin",
  async ({ id, status, trackingNumber }, { rejectWithValue }) => {
    try {
      const data = await orderService.updateOrderStatusAdmin(id, { status, trackingNumber });
      return data.data.order;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to update order status.");
    }
  }
);

const orderSlice = createSlice({
  name: "orders",
  initialState,
  reducers: {
    clearOrderError: (state) => {
      state.error = null;
    },
    setSelectedOrder: (state, action) => {
      state.selectedOrder = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyOrders.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.myOrders = action.payload.orders;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchVendorOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.vendorOrders = action.payload.orders;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchAllOrdersAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.adminOrders = action.payload.orders;
        state.pagination = action.payload.pagination;
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        const idx = state.myOrders.findIndex((o) => o._id === action.payload._id);
        if (idx !== -1) state.myOrders[idx] = action.payload;
      });
  },
});

export const { clearOrderError, setSelectedOrder } = orderSlice.actions;
export default orderSlice.reducer;
