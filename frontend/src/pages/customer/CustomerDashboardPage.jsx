/**
 * @file CustomerDashboardPage.jsx
 * @description Customer Portal Landing Dashboard — Quick metrics, recent orders, saved addresses, and profile overview.
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import analyticsService from "../../services/analyticsService";
import {
  FiShoppingBag,
  FiHeart,
  FiMapPin,
  FiArrowRight,
  FiUser,
  FiCheckCircle,
  FiTruck,
  FiPackage
} from "react-icons/fi";

const CustomerDashboardPage = () => {
  const { user } = useSelector((state) => state.auth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await analyticsService.getCustomerAnalytics();
        // res = { success, message, data: { kpis, defaultAddress, recentOrders } }
        const payload = res?.data || res;
        setData(payload);
      } catch (err) {
        console.error("Customer analytics fetch failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const kpis = data?.kpis || {};
  const defaultAddr = data?.defaultAddress;
  const recentOrders = data?.recentOrders || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-8">
      
      {/* Header Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-8 rounded-3xl shadow-xl border border-indigo-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="text-indigo-400 font-extrabold text-xs uppercase tracking-widest block mb-1">
            Customer Dashboard
          </span>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1">
            Manage your orders, saved wishlist items, and delivery preferences
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/products"
            className="flex items-center gap-2 px-5 py-3 bg-white text-indigo-900 font-bold text-xs rounded-2xl shadow-lg hover:bg-indigo-50 transition-all"
          >
            Explore Shop <FiArrowRight />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
          <div className="spinner mx-auto mb-3"></div>
          <p className="text-slate-500 font-medium text-sm">Loading your account metrics...</p>
        </div>
      ) : (
        <>
          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            {/* Total Orders */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Orders</span>
                <span className="font-heading font-black text-2xl text-slate-900">{kpis.totalOrders || 0}</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl">
                <FiShoppingBag />
              </div>
            </div>

            {/* Wishlist Items */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Wishlist Items</span>
                <span className="font-heading font-black text-2xl text-slate-900">{kpis.wishlistCount || 0}</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl">
                <FiHeart />
              </div>
            </div>

            {/* Saved Address Status */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Default Address</span>
                <span className="font-heading font-bold text-sm text-slate-900 block truncate max-w-[150px]">
                  {defaultAddr ? defaultAddr.city : "No default set"}
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl">
                <FiMapPin />
              </div>
            </div>
          </div>

          {/* Grid layout for Recent Orders & Address Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left 2 Cols: Recent Orders */}
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-heading font-extrabold text-lg text-slate-900">Recent Purchases</h3>
                <Link to="/customer/orders" className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                  View All Orders <FiArrowRight />
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs font-medium">
                  You haven't placed any orders yet. Start shopping!
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentOrders.map((ord) => (
                    <div key={ord._id} className="py-3.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-bold text-slate-900">{ord.orderNumber}</span>
                        <span className="text-slate-400 ml-2">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-slate-900">
                          ₹{ord.grandTotal?.toLocaleString("en-IN")}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-bold text-indigo-700 uppercase">
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Col: Default Delivery Address Card */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <FiMapPin className="text-indigo-600" /> Default Address
                </h3>
                <Link to="/customer/addresses" className="text-xs font-bold text-indigo-600 hover:underline">
                  Manage →
                </Link>
              </div>

              {defaultAddr ? (
                <div className="text-xs text-slate-600 space-y-1 leading-relaxed">
                  <p className="font-bold text-slate-900">{defaultAddr.fullName}</p>
                  <p>{defaultAddr.addressLine1}</p>
                  <p>{defaultAddr.city}, {defaultAddr.state} - <span className="font-mono font-bold">{defaultAddr.pincode}</span></p>
                  <p className="text-slate-400">Phone: {defaultAddr.phone}</p>
                </div>
              ) : (
                <div className="text-xs text-slate-400 py-4 text-center">
                  No default shipping address saved.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CustomerDashboardPage;
