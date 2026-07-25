/**
 * @file wishlistSlice.js
 * @description Redux Toolkit slice for Wishlist state management.
 */

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import wishlistService from "../../services/wishlistService";

const initialState = {
  wishlist: null,
  loading: false,
  error: null,
};

export const fetchWishlist = createAsyncThunk(
  "wishlist/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const data = await wishlistService.getWishlist();
      return data.data.wishlist;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch wishlist.");
    }
  }
);

export const addToWishlist = createAsyncThunk(
  "wishlist/add",
  async (payload, { rejectWithValue }) => {
    try {
      const productId = typeof payload === "object" ? payload.productId : payload;
      const variantName = typeof payload === "object" ? payload.variantName : null;
      const data = await wishlistService.addToWishlist(productId, variantName);
      return data.data.wishlist;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to add to wishlist.");
    }
  }
);

export const removeFromWishlist = createAsyncThunk(
  "wishlist/remove",
  async (payload, { rejectWithValue }) => {
    try {
      const productId = typeof payload === "object" ? payload.productId : payload;
      const variantName = typeof payload === "object" ? payload.variantName : null;
      const data = await wishlistService.removeFromWishlist(productId, variantName);
      return data.data.wishlist;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to remove from wishlist.");
    }
  }
);

export const moveToCart = createAsyncThunk(
  "wishlist/moveToCart",
  async (payload, { rejectWithValue }) => {
    try {
      const productId = typeof payload === "object" ? payload.productId : payload;
      const variantName = typeof payload === "object" ? payload.variantName : null;
      const data = await wishlistService.moveToCart(productId, variantName);
      return data.data.wishlist;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to move item to cart.");
    }
  }
);

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    clearWishlistError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.loading = false;
        state.wishlist = action.payload;
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addMatcher(
        (action) =>
          [
            addToWishlist.fulfilled.type,
            removeFromWishlist.fulfilled.type,
            moveToCart.fulfilled.type,
          ].includes(action.type),
        (state, action) => {
          state.wishlist = action.payload;
        }
      );
  },
});

export const { clearWishlistError } = wishlistSlice.actions;
export default wishlistSlice.reducer;
