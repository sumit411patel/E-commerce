/**
 * @file HomePage.jsx
 * @description Landing page displaying hero search, category grid, featured products, top sellers banner, and features showcase.
 */

import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchCategories } from "../../redux/slices/categorySlice";
import { fetchProducts } from "../../redux/slices/productSlice";
import ProductCard from "../../components/ui/ProductCard";
import { FiSearch, FiArrowRight, FiShield, FiTruck, FiHeadphones, FiCheckCircle } from "react-icons/fi";

function HomePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = React.useState("");

  const { categories } = useSelector((state) => state.categories);
  const { products } = useSelector((state) => state.products);

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchProducts({ limit: 8 }));
  }, [dispatch]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <div className="space-y-16 fade-in pb-12">
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-950 text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        
        {/* Background Decorative Circles */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"></div>

        <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-1.5 rounded-full text-indigo-200 text-xs font-semibold border border-white/10">
            <span>✨ Multi Vendor Marketplace Platform</span>
          </div>

          <h1 className="font-heading font-extrabold text-3xl sm:text-6xl tracking-tight leading-tight">
            Discover Thousands of Products from ShopMart<span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-amber-500">Verified Vendors</span>
          </h1>

          <p className="text-indigo-100 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Shop electronics, fashion, books, sports and more with secure payment, express shipping, and easy returns.
          </p>

          {/* Hero Search Box */}
          <form onSubmit={handleHeroSearch} className="max-w-2xl mx-auto relative flex items-center pt-4">
            <input
              type="text"
              placeholder="Search for smartphones, laptops, fashion, brands..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-32 py-4 rounded-2xl bg-white text-slate-900 placeholder-slate-400 font-medium text-sm sm:text-base shadow-2xl focus:outline-none focus:ring-4 focus:ring-indigo-300"
            />
            <FiSearch className="absolute left-4 top-8 text-slate-400 text-xl" />
            <button
              type="submit"
              className="absolute right-2 top-6 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition-all"
            >
              Search
            </button>
          </form>

          {/* Popular Search Tags */}
          <div className="flex items-center justify-center gap-2 text-xs text-indigo-200 flex-wrap pt-2">
            <span className="font-semibold text-white">Popular:</span>
            {["iPhone 15", "MacBook Pro", "Sony XM5", "Headphones"].map((tag) => (
              <button
                key={tag}
                onClick={() => navigate(`/products?search=${encodeURIComponent(tag)}`)}
                className="bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: FiTruck, title: "Express Shipping", desc: "Free delivery on orders over ₹999", color: "text-indigo-600 bg-indigo-50" },
            { icon: FiShield, title: "Secure Payments", desc: "Razorpay 256-bit encrypted checkout", color: "text-emerald-600 bg-emerald-50" },
            { icon: FiCheckCircle, title: "Verified Sellers", desc: "100% authentic products guaranteed", color: "text-purple-600 bg-purple-50" },
            { icon: FiHeadphones, title: "24/7 Support", desc: "Dedicated customer service team", color: "text-amber-600 bg-amber-50" },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className={`p-4 rounded-2xl ${item.color} text-2xl`}>
                  <Icon />
                </div>
                <div>
                  <h4 className="font-heading font-extrabold text-sm text-slate-900">{item.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Categories Grid */}
      {categories && categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-extrabold text-2xl text-slate-900">Explore Categories</h2>
              <p className="text-xs text-slate-500">Browse products by your favorite category</p>
            </div>
            <Link to="/products" className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
              View All Categories <FiArrowRight />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all text-center group"
              >
                <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 border border-slate-100 overflow-hidden mb-3 group-hover:scale-105 transition-transform flex items-center justify-center">
                  {cat.image?.url ? (
                    <img src={cat.image.url} alt={cat.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl">📁</span>
                  )}
                </div>
                <h3 className="font-heading font-extrabold text-slate-900 text-xs group-hover:text-indigo-600 transition-colors line-clamp-1">
                  {cat.name}
                </h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading font-extrabold text-2xl text-slate-900">Featured Products</h2>
            <p className="text-xs text-slate-500">Handpicked top deals from our verified vendors</p>
          </div>
          <Link to="/products" className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
            See All Products <FiArrowRight />
          </Link>
        </div>

        {products && products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 8).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-100">
            <p className="text-slate-500 text-sm">No products available yet.</p>
          </div>
        )}
      </section>

      {/* Become a Vendor Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white rounded-3xl p-8 sm:p-12 border border-indigo-900/40 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 text-center md:text-left">
            <span className="text-xs font-extrabold text-indigo-400 uppercase tracking-widest block">Vendor Registration</span>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-white">Sell Your Products on ShopMart</h2>
            <p className="text-slate-300 font-medium text-xs sm:text-sm max-w-lg leading-relaxed">
              Reach millions of active buyers with your custom storefront, inventory control, and fast payouts.
            </p>
          </div>
          <Link
            to="/register?role=salesperson"
            className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-2xl shadow-lg shadow-indigo-500/30 transition-all flex-shrink-0"
          >
            Become a Seller Now
          </Link>
        </div>
      </section>

    </div>
  );
}

export default HomePage;
