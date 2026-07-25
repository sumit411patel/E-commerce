/**
 * @file CategoryProductsPage.jsx
 * @description Dedicated landing page for products of a specific category (e.g. /category/electronics).
 */

import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchProducts } from "../../redux/slices/productSlice";
import categoryService from "../../services/categoryService";
import ProductCard from "../../components/ui/ProductCard";
import Pagination from "../../components/common/Pagination";
import { FiChevronRight, FiGrid, FiFolder } from "react-icons/fi";

const CategoryProductsPage = () => {
  const { slug } = useParams();
  const dispatch = useDispatch();

  const [category, setCategory] = useState(null);
  const [loadingCat, setLoadingCat] = useState(true);

  const { products, pagination, loading: loadingProd } = useSelector((state) => state.products);

  useEffect(() => {
    const loadCategoryAndProducts = async () => {
      setLoadingCat(true);
      try {
        const res = await categoryService.getCategories({ mode: "flat" });
        const foundCat = res.data.categories.find((c) => c.slug === slug);
        if (foundCat) {
          setCategory(foundCat);
          dispatch(fetchProducts({ category: foundCat._id }));
        }
      } catch {
        // Fallback
      } finally {
        setLoadingCat(false);
      }
    };

    loadCategoryAndProducts();
  }, [slug, dispatch]);

  if (loadingCat) {
    return (
      <div className="p-16 text-center">
        <div className="spinner mx-auto mb-3"></div>
        <p className="text-slate-500 font-medium text-sm">Loading category...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-8">
      
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
        <Link to="/" className="hover:text-indigo-600">Home</Link>
        <FiChevronRight />
        <Link to="/products" className="hover:text-indigo-600">Categories</Link>
        <FiChevronRight />
        <span className="text-slate-900 font-bold">{category?.name || slug}</span>
      </div>

      {/* Category Banner Header */}
      <div className="relative bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white rounded-3xl p-8 sm:p-12 overflow-hidden shadow-xl border border-indigo-900/40">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-block px-3 py-1 bg-white/10 backdrop-blur-sm text-indigo-400 text-xs font-extrabold uppercase tracking-widest rounded-full mb-3 border border-white/10">
            Category Showcase
          </span>
          <h1 className="font-heading font-black text-3xl sm:text-5xl tracking-tight text-white">
            {category?.name || slug}
          </h1>
          {category?.description && (
            <p className="mt-3 text-slate-300 font-medium text-sm sm:text-base leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
      </div>

      {/* Products Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-extrabold text-xl text-slate-900 flex items-center gap-2">
            <FiGrid className="text-indigo-600" /> Products in {category?.name}
          </h2>
          <span className="text-xs text-slate-500 font-semibold">
            {pagination?.totalItems || products.length} Items Found
          </span>
        </div>

        {loadingProd ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 text-sm">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-100 space-y-3">
            <FiFolder className="text-4xl text-slate-300 mx-auto" />
            <h3 className="font-heading font-extrabold text-xl text-slate-800">No Products in this Category</h3>
            <p className="text-xs text-slate-500">Check back soon for new inventory.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}

        <Pagination pagination={pagination} onPageChange={(p) => dispatch(fetchProducts({ category: category?._id, page: p }))} />
      </div>
    </div>
  );
};

export default CategoryProductsPage;
