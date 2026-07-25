/**
 * @file cartSlice.js
 * @description Redux Toolkit slice for Cart state management & price calculations.
 */

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import cartService from "../../services/cartService";

const initialState = {
  cart: null,
  summary: {
    subtotal: 0,
    tax: 0,
    shipping: 0,
    couponDiscount: 0,
    grandTotal: 0,
    totalItems: 0,
  },
  loading: false,
  error: null,
};

export const fetchCart = createAsyncThunk(
  "cart/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const data = await cartService.getCart();
      return { cart: data.data.cart, summary: data.data.summary };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch cart.");
    }
  }
);

export const addToCart = createAsyncThunk(
  "cart/add",
  async ({ productId, quantity = 1, variantName = null }, { rejectWithValue }) => {
    try {
      const data = await cartService.addToCart(productId, quantity, variantName);
      return { cart: data.data.cart, summary: data.data.summary };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to add product to cart.");
    }
  }
);

export const updateCartItemQuantity = createAsyncThunk(
  "cart/updateQuantity",
  async ({ productId, quantity, variantName = null }, { rejectWithValue }) => {
    try {
      const data = await cartService.updateQuantity(productId, quantity, variantName);
      return { cart: data.data.cart, summary: data.data.summary };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to update item quantity.");
    }
  }
);

export const removeFromCart = createAsyncThunk(
  "cart/remove",
  async ({ productId, variantName = null }, { rejectWithValue }) => {
    try {
      const data = await cartService.removeFromCart(productId, variantName);
      return { cart: data.data.cart, summary: data.data.summary };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to remove item from cart.");
    }
  }
);

export const clearCart = createAsyncThunk(
  "cart/clear",
  async (_, { rejectWithValue }) => {
    try {
      const data = await cartService.clearCart();
      return { cart: data.data.cart, summary: data.data.summary };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to clear cart.");
    }
  }
);

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    clearCartError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload.cart;
        state.summary = action.payload.summary;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addMatcher(
        (action) =>
          [
            addToCart.fulfilled.type,
            updateCartItemQuantity.fulfilled.type,
            removeFromCart.fulfilled.type,
            clearCart.fulfilled.type,
          ].includes(action.type),
        (state, action) => {
          state.cart = action.payload.cart;
          state.summary = action.payload.summary;
        }
      );
  },
});

export const { clearCartError } = cartSlice.actions;
export default cartSlice.reducer;
