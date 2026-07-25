/**
 * @file PublicLayout.jsx
 * @description Layout component for public pages with interactive Navbar and Footer.
 * Restricts Admin users to Admin URLs (/admin/...) by redirecting to Admin Dashboard if they visit customer/public pages.
 */

import React, { useEffect } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Navbar from "../components/common/Navbar";

function PublicLayout() {
  const { user } = useSelector((state) => state.auth);
  const location = useLocation();
  const navigate = useNavigate();

  // Enforce Admin and Salesperson Access Boundaries:
  // Admin users can ONLY access /admin/... routes
  // Salesperson users can ONLY access /seller/... routes
  // But NOT /customer/cart (will be handled by CartPage itself)
  useEffect(() => {
    if (user?.role === "admin" && !location.pathname.startsWith("/admin")) {
      navigate("/admin/dashboard", { replace: true });
    } else if (user?.role === "salesperson" && !location.pathname.startsWith("/seller")) {
      navigate("/seller/dashboard", { replace: true });
    }
  }, [user, location, navigate]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800">
      {/* Top Navbar */}
      <Navbar />

      {/* Main Outlet */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-lg">
                🛒
              </div>
              <span className="font-heading font-extrabold text-xl text-white">ShopMart</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Multi Vendor E-Commerce Marketplace. Connecting thousands of sellers with buyers worldwide.
            </p>
          </div>
          <div>
            <h4 className="font-heading font-bold text-sm text-white mb-3 uppercase tracking-wider">Quick Links</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/" className="hover:text-indigo-400 transition-colors">Home</Link></li>
              <li><Link to="/products" className="hover:text-indigo-400 transition-colors">Products</Link></li>
              <li><Link to="/about" className="hover:text-indigo-400 transition-colors">About Us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading font-bold text-sm text-white mb-3 uppercase tracking-wider">Sell With Us</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/register?role=salesperson" className="hover:text-indigo-400 transition-colors">Become a Vendor</Link></li>
              <li><Link to="/seller/dashboard" className="hover:text-indigo-400 transition-colors">Vendor Portal</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading font-bold text-sm text-white mb-3 uppercase tracking-wider">Customer Care</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/contact" className="hover:text-indigo-400 transition-colors">Contact Support</Link></li>
              <li><Link to="/faq" className="hover:text-indigo-400 transition-colors">FAQs</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-slate-800 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} ShopMart. Built with MERN Stack. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default PublicLayout;
