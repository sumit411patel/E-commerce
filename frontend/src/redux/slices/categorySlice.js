/**
 * @file categorySlice.js
 * @description Redux Toolkit slice for Category management.
 */

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import categoryService from "../../services/categoryService";

const initialState = {
  categories: [],
  categoryTree: [],
  selectedCategory: null,
  loading: false,
  error: null,
};

// ─── Async Thunks ─────────────────────────────────────────────────────────────

export const fetchCategories = createAsyncThunk(
  "categories/fetchAll",
  async (params, { rejectWithValue }) => {
    try {
      const data = await categoryService.getCategories(params);
      return data.data.categories;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch categories.");
    }
  }
);

export const fetchCategoryTree = createAsyncThunk(
  "categories/fetchTree",
  async (_, { rejectWithValue }) => {
    try {
      const data = await categoryService.getCategories({ mode: "tree" });
      return data.data.categories;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch category tree.");
    }
  }
);

export const createCategory = createAsyncThunk(
  "categories/create",
  async (formData, { rejectWithValue, dispatch }) => {
    try {
      const data = await categoryService.createCategory(formData);
      dispatch(fetchCategories());
      return data.data.category;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to create category.");
    }
  }
);

export const updateCategory = createAsyncThunk(
  "categories/update",
  async ({ id, formData }, { rejectWithValue, dispatch }) => {
    try {
      const data = await categoryService.updateCategory(id, formData);
      dispatch(fetchCategories());
      return data.data.category;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to update category.");
    }
  }
);

export const toggleCategoryStatus = createAsyncThunk(
  "categories/toggleStatus",
  async (id, { rejectWithValue, dispatch }) => {
    try {
      const data = await categoryService.toggleStatus(id);
      dispatch(fetchCategories());
      return data.data.category;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to toggle status.");
    }
  }
);

export const deleteCategory = createAsyncThunk(
  "categories/delete",
  async (id, { rejectWithValue, dispatch }) => {
    try {
      await categoryService.deleteCategory(id);
      dispatch(fetchCategories());
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to delete category.");
    }
  }
);

// ─── Slice ───────────────────────────────────────────────────────────────────
const categorySlice = createSlice({
  name: "categories",
  initialState,
  reducers: {
    clearCategoryError: (state) => {
      state.error = null;
    },
    setSelectedCategory: (state, action) => {
      state.selectedCategory = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchCategories
      .addCase(fetchCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.categories = action.payload;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // fetchCategoryTree
      .addCase(fetchCategoryTree.fulfilled, (state, action) => {
        state.categoryTree = action.payload;
      })
      // createCategory
      .addCase(createCategory.pending, (state) => {
        state.loading = true;
      })
      .addCase(createCategory.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createCategory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // updateCategory
      .addCase(updateCategory.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateCategory.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateCategory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCategoryError, setSelectedCategory } = categorySlice.actions;
export default categorySlice.reducer;
