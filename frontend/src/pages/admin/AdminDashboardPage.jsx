/**
 * @file AdminDashboardPage.jsx
 * @description Admin Control Panel Dashboard — Platform revenue, user metrics, order distribution, pending product moderation & quick actions.
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import analyticsService from "../../services/analyticsService";
import productService from "../../services/productService";
import { toast } from "react-hot-toast";
import {
  FiUsers,
  FiShoppingBag,
  FiBox,
  FiFolder,
  FiUserCheck,
  FiBriefcase,
  FiArrowRight,
  FiCheckCircle,
  FiXCircle
} from "react-icons/fi";

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const res = await analyticsService.getAdminAnalytics();
      const payload = res?.data || res;
      setData(payload);
    } catch (err) {
      console.error("Admin analytics fetch failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleApproveProduct = async (id) => {
    try {
      await productService.approveProduct(id);
      toast.success("Product approved!");
      fetchAnalytics();
    } catch {
      toast.error("Failed to approve product.");
    }
  };

  const handleRejectProduct = async (id) => {
    try {
      await productService.rejectProduct(id, "Rejected by Admin from Dashboard");
      toast.success("Product rejected.");
      fetchAnalytics();
    } catch {
      toast.error("Failed to reject product.");
    }
  };

  const kpis = data?.kpis || {};
  const pendingProducts = data?.pendingProductsList || [];
  const recentOrders = data?.recentOrders || [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 fade-in">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-indigo-600 font-bold text-xs uppercase tracking-wider block mb-1">
            Platform Master Admin Panel
          </span>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-slate-900">
            System Administration Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor platform-wide revenue, multi-vendor activity, products & user management
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/users"
            className="px-4 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-2xl shadow-lg shadow-indigo-200"
          >
            Manage Users
          </Link>
          <Link
            to="/admin/categories"
            className="px-4 py-2.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-2xl hover:bg-slate-200"
          >
            Categories
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
          <div className="spinner mx-auto mb-3"></div>
          <p className="text-slate-500 font-medium text-sm">Loading admin metrics...</p>
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Total Platform Revenue */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl font-black font-heading">
                ₹
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Gross Platform Sales</span>
                <span className="font-heading font-black text-2xl text-slate-900">
                  ₹{(kpis.totalRevenue || 0).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Customers */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl">
                <FiUsers />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Customers</span>
                <span className="font-heading font-black text-2xl text-slate-900">
                  {kpis.totalCustomers || 0}
                </span>
              </div>
            </div>

            {/* Vendors (Sales Persons) */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-2xl">
                <FiBriefcase />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Sales Persons (Vendors)</span>
                <span className="font-heading font-black text-2xl text-slate-900">
                  {kpis.totalVendors || 0}
                </span>
              </div>
            </div>

            {/* Products & Approvals */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-2xl">
                <FiBox />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Products (Pending Approval)</span>
                <span className="font-heading font-black text-2xl text-slate-900">
                  {kpis.totalProducts || 0} pending
                </span>
              </div>
            </div>
          </div>

          {/* Pending Product Submissions Widget */}
          {pendingProducts.length > 0 && (
            <div className="bg-amber-50/50 p-6 rounded-3xl border border-amber-200/60 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-extrabold text-base text-amber-900 flex items-center gap-2">
                  <FiBox className="text-amber-600" /> Pending Product Moderation Queue ({pendingProducts.length})
                </h3>
                <Link to="/admin/products" className="text-xs font-bold text-amber-800 hover:underline">
                  View Moderation Table →
                </Link>
              </div>

              <div className="divide-y divide-amber-200/50 bg-white rounded-2xl border border-amber-100 overflow-hidden text-xs">
                {pendingProducts.map((prod) => (
                  <div key={prod._id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{prod.name}</p>
                      <p className="text-slate-500">
                        Seller: <strong className="text-slate-800">{prod.seller?.storeName || "Vendor"}</strong> • Price: ₹{prod.price}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleApproveProduct(prod._id)}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-1 shadow-sm"
                      >
                        <FiCheckCircle /> Approve
                      </button>
                      <button
                        onClick={() => handleRejectProduct(prod._id)}
                        className="px-3 py-1.5 bg-rose-100 text-rose-700 hover:bg-rose-200 rounded-xl font-bold flex items-center gap-1"
                      >
                        <FiXCircle /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Orders Table */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-lg text-slate-900">Recent Platform Sales</h3>
              <Link to="/admin/orders" className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                View All Orders <FiArrowRight />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {recentOrders.map((ord) => (
                <div key={ord._id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-bold text-slate-900">{ord.orderNumber}</span>
                    <span className="text-slate-400 ml-2">Customer: {ord.customer?.firstName}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-900">₹{ord.grandTotal?.toLocaleString("en-IN")}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-bold text-indigo-700 uppercase">
                      {ord.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboardPage;
