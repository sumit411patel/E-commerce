/**
 * @file productSlice.js
 * @description Redux Toolkit slice for Product state management.
 */

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import productService from "../../services/productService";

const initialState = {
  products: [],
  myProducts: [],
  selectedProduct: null,
  pagination: null,
  loading: false,
  error: null,
};

// ─── Async Thunks ─────────────────────────────────────────────────────────────

export const fetchProducts = createAsyncThunk(
  "products/fetchAll",
  async (params, { rejectWithValue }) => {
    try {
      const data = await productService.getProducts(params);
      return { products: data.data.products, pagination: data.pagination };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch products.");
    }
  }
);

export const fetchMyProducts = createAsyncThunk(
  "products/fetchMyProducts",
  async (params, { rejectWithValue }) => {
    try {
      const data = await productService.getMyProducts(params);
      return { products: data.data.products, pagination: data.pagination };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch vendor products.");
    }
  }
);

export const fetchProductById = createAsyncThunk(
  "products/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const data = await productService.getProductById(id);
      return data.data.product;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch product details.");
    }
  }
);

export const createProduct = createAsyncThunk(
  "products/create",
  async (formData, { rejectWithValue }) => {
    try {
      const data = await productService.createProduct(formData);
      return data.data.product;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to create product.");
    }
  }
);

export const updateProduct = createAsyncThunk(
  "products/update",
  async ({ id, formData }, { rejectWithValue }) => {
    try {
      const data = await productService.updateProduct(id, formData);
      return data.data.product;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to update product.");
    }
  }
);

export const deleteProduct = createAsyncThunk(
  "products/delete",
  async (id, { rejectWithValue }) => {
    try {
      await productService.deleteProduct(id);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to delete product.");
    }
  }
);

export const approveProduct = createAsyncThunk(
  "products/approve",
  async (id, { rejectWithValue }) => {
    try {
      const data = await productService.approveProduct(id);
      return data.data.product;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to approve product.");
    }
  }
);

export const rejectProduct = createAsyncThunk(
  "products/reject",
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      const data = await productService.rejectProduct(id, reason);
      return data.data.product;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to reject product.");
    }
  }
);

export const toggleHideProduct = createAsyncThunk(
  "products/toggleHide",
  async (id, { rejectWithValue }) => {
    try {
      const data = await productService.toggleHideProduct(id);
      return data.data.product;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to toggle status.");
    }
  }
);

export const toggleFeaturedProduct = createAsyncThunk(
  "products/toggleFeatured",
  async (id, { rejectWithValue }) => {
    try {
      const data = await productService.toggleFeaturedProduct(id);
      return data.data.product;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to toggle featured.");
    }
  }
);

// ─── Slice ───────────────────────────────────────────────────────────────────
const productSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    clearProductError: (state) => {
      state.error = null;
    },
    setSelectedProduct: (state, action) => {
      state.selectedProduct = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchProducts
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload.products;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // fetchMyProducts
      .addCase(fetchMyProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.myProducts = action.payload.products;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchMyProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // fetchProductById
      .addCase(fetchProductById.fulfilled, (state, action) => {
        state.selectedProduct = action.payload;
      })
      // createProduct
      .addCase(createProduct.fulfilled, (state, action) => {
        state.myProducts.unshift(action.payload);
        state.products.unshift(action.payload);
      })
      // updateProduct
      .addCase(updateProduct.fulfilled, (state, action) => {
        const indexMy = state.myProducts.findIndex((p) => p._id === action.payload._id);
        if (indexMy !== -1) state.myProducts[indexMy] = action.payload;

        const indexAll = state.products.findIndex((p) => p._id === action.payload._id);
        if (indexAll !== -1) state.products[indexAll] = action.payload;
      })
      // deleteProduct
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.myProducts = state.myProducts.filter((p) => p._id !== action.payload);
        state.products = state.products.filter((p) => p._id !== action.payload);
      })
      // approve / reject / hide / featured
      .addMatcher(
        (action) =>
          [
            approveProduct.fulfilled.type,
            rejectProduct.fulfilled.type,
            toggleHideProduct.fulfilled.type,
            toggleFeaturedProduct.fulfilled.type,
          ].includes(action.type),
        (state, action) => {
          const indexMy = state.myProducts.findIndex((p) => p._id === action.payload._id);
          if (indexMy !== -1) state.myProducts[indexMy] = action.payload;

          const indexAll = state.products.findIndex((p) => p._id === action.payload._id);
          if (indexAll !== -1) state.products[indexAll] = action.payload;
        }
      );
  },
});

export const { clearProductError, setSelectedProduct } = productSlice.actions;
export default productSlice.reducer;
