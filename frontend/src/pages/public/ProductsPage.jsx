/**
 * @file ProductsPage.jsx
 * @description Public Shop Catalog Page with full Filter Sidebar, Search, Sorting, Grid/List views, and Pagination.
 */

import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchProducts } from "../../redux/slices/productSlice";
import { fetchCategories } from "../../redux/slices/categorySlice";
import ProductCard from "../../components/ui/ProductCard";
import Pagination from "../../components/common/Pagination";
import {
  FiFilter,
  FiGrid,
  FiList,
  FiSearch,
  FiX,
  FiStar,
  FiRotateCcw,
  FiChevronRight
} from "react-icons/fi";

const ProductsPage = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  const { products, pagination, loading } = useSelector((state) => state.products);
  const { categories } = useSelector((state) => state.categories);

  const [viewMode, setViewMode] = useState("grid");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Filter States initialized from URL search params
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [brand, setBrand] = useState(searchParams.get("brand") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [minRating, setMinRating] = useState(searchParams.get("minRating") || "");
  const [inStock, setInStock] = useState(searchParams.get("inStock") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(parseInt(searchParams.get("page"), 10) || 1);

  // Sync state with URL params and fetch products
  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (selectedCategory) params.category = selectedCategory;
    if (brand) params.brand = brand;
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;
    if (minRating) params.minRating = minRating;
    if (inStock) params.inStock = "true";
    if (sort) params.sort = sort;
    if (page > 1) params.page = page;

    setSearchParams(params, { replace: true });
    dispatch(fetchProducts(params));

    const interval = setInterval(() => {
      dispatch(fetchProducts(params));
    }, 30000);

    return () => clearInterval(interval);
  }, [dispatch, search, selectedCategory, brand, minPrice, maxPrice, minRating, inStock, sort, page]);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setBrand("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("");
    setInStock(false);
    setSort("newest");
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in">
      
      {/* Breadcrumb Header */}
      <div className="flex items-center gap-2 text-xs text-slate-400 font-medium mb-6">
        <span>Home</span>
        <FiChevronRight />
        <span className="text-slate-800 font-bold">Shop Products</span>
      </div>

      {/* Main Container */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Sidebar Filter Panel (Desktop & Mobile Drawer) */}
        <aside
          className={`fixed lg:relative inset-0 z-40 lg:z-auto bg-white lg:bg-transparent p-6 lg:p-0 overflow-y-auto lg:overflow-visible transition-all duration-300 ${
            mobileFilterOpen ? "block" : "hidden lg:block"
          }`}
        >
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            
            {/* Filter Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 font-heading font-extrabold text-slate-900 text-lg">
                <FiFilter className="text-indigo-600" /> Filters
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetFilters}
                  className="flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                  title="Clear All Filters"
                >
                  <FiRotateCcw /> Reset
                </button>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="lg:hidden p-1.5 text-slate-400"
                >
                  <FiX className="text-xl" />
                </button>
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <h4 className="font-heading font-bold text-slate-900 text-sm mb-3 uppercase tracking-wider">
                Categories
              </h4>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                <button
                  onClick={() => { setSelectedCategory(""); setPage(1); }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === ""
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    onClick={() => { setSelectedCategory(cat._id); setPage(1); }}
                    className={`w-full flex items-center justify-between text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      selectedCategory === cat._id
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="text-[10px] opacity-75 font-mono">({cat.productCount || 0})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div className="border-t border-slate-100 pt-5">
              <h4 className="font-heading font-bold text-slate-900 text-sm mb-3 uppercase tracking-wider">
                Price Range (₹)
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                  className="form-input text-xs py-1.5"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                  className="form-input text-xs py-1.5"
                />
              </div>
            </div>

            {/* Minimum Rating Filter */}
            <div className="border-t border-slate-100 pt-5">
              <h4 className="font-heading font-bold text-slate-900 text-sm mb-3 uppercase tracking-wider">
                Minimum Rating
              </h4>
              <div className="space-y-2">
                {[4, 3, 2].map((stars) => (
                  <label key={stars} className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="radio"
                      name="rating"
                      checked={minRating === String(stars)}
                      onChange={() => { setMinRating(String(stars)); setPage(1); }}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="flex items-center gap-1 text-amber-400">
                      {[...Array(stars)].map((_, i) => (
                        <FiStar key={i} className="fill-amber-400 text-xs" />
                      ))}
                    </div>
                    <span className="text-slate-500">& above</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Availability Filter */}
            <div className="border-t border-slate-100 pt-5">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => { setInStock(e.target.checked); setPage(1); }}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                />
                <span>In Stock Products Only</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Product Catalog Column */}
        <main className="lg:col-span-3 space-y-6">
          
          {/* Top Toolbar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            
            {/* Search Input & Mobile Filter Toggle */}
            <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
              <button
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden p-2.5 bg-slate-100 text-slate-700 rounded-xl"
              >
                <FiFilter />
              </button>

              <div className="relative flex-1 max-w-md">
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                />
                <FiSearch className="absolute left-3 top-2.5 text-slate-400" />
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <FiX />
                  </button>
                )}
              </div>
            </div>

            {/* Sort & View Mode */}
            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 hidden sm:inline">Sort:</span>
                <select
                  value={sort}
                  onChange={(e) => { setSort(e.target.value); setPage(1); }}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none"
                >
                  <option value="newest">Newest Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                  <option value="popular">Most Popular</option>
                  <option value="oldest">Oldest</option>
                </select>
              </div>

              {/* View Toggle */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                    viewMode === "grid" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"
                  }`}
                  title="Grid View"
                >
                  <FiGrid />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                    viewMode === "list" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"
                  }`}
                  title="List View"
                >
                  <FiList />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filter Pills */}
          {(selectedCategory || brand || minPrice || maxPrice || minRating || inStock || search) && (
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-slate-400 font-medium">Active Filters:</span>
              {selectedCategory && (
                <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100 font-semibold">
                  Category <FiX className="cursor-pointer" onClick={() => setSelectedCategory("")} />
                </span>
              )}
              {search && (
                <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100 font-semibold">
                  "{search}" <FiX className="cursor-pointer" onClick={() => setSearch("")} />
                </span>
              )}
              {inStock && (
                <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100 font-semibold">
                  In Stock <FiX className="cursor-pointer" onClick={() => setInStock(false)} />
                </span>
              )}
            </div>
          )}

          {/* Product Grid / List */}
          {loading ? (
            <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
              <div className="spinner mx-auto mb-3"></div>
              <p className="text-slate-500 text-sm font-medium">Fetching products...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-3xl border border-slate-100 space-y-3">
              <div className="text-4xl">🔍</div>
              <h3 className="font-heading font-extrabold text-xl text-slate-800">No Products Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No items matched your current filter criteria. Try resetting your search or filter tags.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-200"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                  : "space-y-4"
              }
            >
              {products.map((product) => (
                <ProductCard key={product._id} product={product} viewMode={viewMode} />
              ))}
            </div>
          )}

          {/* Pagination Component */}
          <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
        </main>
      </div>
    </div>
  );
};

export default ProductsPage;
