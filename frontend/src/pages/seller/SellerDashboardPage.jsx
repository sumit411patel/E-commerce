/**
 * @file SellerDashboardPage.jsx
 * @description Sales Person (Vendor) Dashboard — Store sales revenue KPIs, low stock warnings, and recent order fulfillment.
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import analyticsService from "../../services/analyticsService";
import {
  FiShoppingBag,
  FiBox,
  FiAlertTriangle,
  FiPlus,
  FiArrowRight,
  FiPackage,
  FiCheckCircle,
  FiCalendar,
  FiUser
} from "react-icons/fi";

const SellerDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await analyticsService.getVendorAnalytics();
        // res = { success, message, data: { kpis, lowStockProducts, recentOrders } }
        const payload = res?.data || res;
        setData(payload);
      } catch (err) {
        console.error("Vendor analytics fetch failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const kpis = data?.kpis || {};
  const lowStock = data?.lowStockProducts || [];
  const recentOrders = data?.recentOrders || [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 fade-in">
      
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-8 rounded-3xl shadow-xl border border-indigo-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="text-indigo-400 font-extrabold text-xs uppercase tracking-widest block mb-1">
            Sales Person Portal
          </span>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
            Seller Performance Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1">
            Track your store sales revenue, active product metrics, and recent order activity
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/seller/products"
            className="flex items-center gap-2 px-5 py-3 bg-white text-indigo-900 font-bold text-xs rounded-2xl shadow-lg hover:bg-indigo-50 transition-all cursor-pointer"
          >
            <FiPlus /> Add New Product
          </Link>
          <Link
            to="/seller/orders"
            className="flex items-center gap-2 px-5 py-3 bg-indigo-900/80 text-white font-bold text-xs rounded-2xl border border-indigo-700/60 hover:bg-indigo-800 transition-all cursor-pointer"
          >
            <FiPackage /> Manage Orders
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
          <div className="spinner mx-auto mb-3"></div>
          <p className="text-slate-500 font-medium text-sm">Loading store metrics...</p>
        </div>
      ) : (
        <>
          {/* KPI Summary Grid (4 Required Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* 1. Store Revenue (Rupees Icon) */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl font-black font-heading">
                ₹
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block">Store Revenue</span>
                <span className="font-heading font-black text-2xl text-slate-900">
                  ₹{(kpis.totalRevenue || 0).toLocaleString("en-IN")}
                </span>
                <span className="text-xs text-slate-500 font-medium block mt-0.5">Total orders value</span>
              </div>
            </div>

            {/* 2. Number of Orders */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl">
                <FiShoppingBag />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block">Number of Orders</span>
                <span className="font-heading font-black text-2xl text-slate-900">
                  {kpis.totalOrders || 0}
                </span>
                <span className="text-xs text-slate-500 font-medium block mt-0.5">Total seller orders</span>
              </div>
            </div>

            {/* 3. Active Products */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-2xl">
                <FiBox />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block">Active Products</span>
                <span className="font-heading font-black text-2xl text-slate-900">
                  {kpis.activeProducts ?? kpis.totalProducts ?? 0}
                </span>
                <span className="text-xs text-slate-500 font-medium block mt-0.5">Out of {kpis.totalProducts || 0} total products</span>
              </div>
            </div>

            {/* 4. Item Sold / Stock Details */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-2xl">
                <FiCheckCircle />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block">Item Sold</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-heading font-black text-2xl text-slate-900">
                    {kpis.totalItemsSold || 0}
                  </span>
                  {kpis.outOfStockProducts > 0 && (
                    <span className="text-[10px] font-extrabold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100">
                      {kpis.outOfStockProducts} Out of Stock
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500 font-medium block mt-0.5">Total units sold</span>
              </div>
            </div>
          </div>

          {/* Low Stock Warning Section (If Any) */}
          {lowStock.length > 0 && (
            <div className="bg-rose-50/50 p-6 rounded-3xl border border-rose-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-700 font-heading font-extrabold text-base">
                  <FiAlertTriangle className="text-xl" /> Low Stock Inventory Warning ({lowStock.length} items)
                </div>
                <Link to="/seller/products" className="text-xs font-bold text-rose-700 underline">Manage Stock</Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {lowStock.map((prod) => (
                  <div key={prod._id} className="p-4 bg-white rounded-2xl border border-rose-100 flex items-center justify-between gap-3 shadow-sm">
                    <div>
                      <p className="font-bold text-slate-900 text-xs line-clamp-1">{prod.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono">₹{prod.price?.toLocaleString("en-IN")}</p>
                    </div>
                    <span className="px-3 py-1 bg-rose-100 text-rose-800 font-extrabold text-xs rounded-full">
                      Only {prod.stock} left
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Table: Last 5 Orders of Logged in Sales Person */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900">Last 5 Orders</h3>
                <p className="text-xs text-slate-400 mt-0.5">Recent customer orders containing your products</p>
              </div>
              <Link to="/seller/orders" className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                View All Orders <FiArrowRight />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                <FiPackage className="text-3xl mx-auto text-slate-300 mb-2" />
                No orders found for your products yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-3">Order Number</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3">Your Items</th>
                      <th className="py-3 px-3">Vendor Total</th>
                      <th className="py-3 px-3">Payment Status</th>
                      <th className="py-3 px-3">Order Status</th>
                      <th className="py-3 px-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {recentOrders.slice(0, 5).map((ord) => {
                      // Calculate vendor items subtotal
                      const vendorTotal = (ord.items || []).reduce(
                        (sum, item) => sum + (item.price * item.quantity),
                        0
                      );

                      return (
                        <tr key={ord._id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                            {ord.orderNumber}
                          </td>
                          <td className="py-3.5 px-3 font-semibold text-slate-800">
                            <div className="flex items-center gap-1.5">
                              <FiUser className="text-slate-400" />
                              <span>
                                {ord.customer?.firstName
                                  ? `${ord.customer.firstName} ${ord.customer.lastName || ""}`
                                  : "Customer"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 font-medium text-slate-600">
                            {ord.items?.map((i) => (
                              <div key={i._id} className="text-slate-900 font-semibold text-xs">
                                {i.name} {i.variantName ? <span className="text-indigo-600 font-bold">({i.variantName})</span> : ""}
                              </div>
                            ))}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-slate-900">
                            ₹{vendorTotal.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                              <FiCheckCircle className="text-xs" /> {ord.payment?.status || "Paid"}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                ord.status === "delivered"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : ord.status === "cancelled"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                              }`}
                            >
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-slate-400 font-mono text-[11px]">
                            <div className="flex items-center gap-1">
                              <FiCalendar />
                              <span>
                                {ord.createdAt
                                  ? new Date(ord.createdAt).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })
                                  : "N/A"}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default SellerDashboardPage;
