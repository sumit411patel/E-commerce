/**
 * @file AdminProductsPage.jsx
 * @description Admin Product Moderation & Platform Management Page.
 * Admins can inspect every product across all vendors, approve, reject with reason, hide, feature, edit, or delete.
 */

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchProducts,
  approveProduct,
  rejectProduct,
  toggleHideProduct,
  toggleFeaturedProduct,
  deleteProduct,
} from "../../redux/slices/productSlice";
import { toast } from "react-hot-toast";
import {
  FiBox,
  FiCheckCircle,
  FiXCircle,
  FiEye,
  FiEyeOff,
  FiStar,
  FiTrash2,
  FiSearch,
  FiImage,
  FiBriefcase,
  FiX
} from "react-icons/fi";

const AdminProductsPage = () => {
  const dispatch = useDispatch();
  const { products, loading } = useSelector((state) => state.products);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [rejectModalId, setRejectModalId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  useEffect(() => {
    const params = {};
    if (statusFilter !== "all") params.status = statusFilter;
    dispatch(fetchProducts(params));
  }, [dispatch, statusFilter]);

  const handleApprove = async (id) => {
    const res = await dispatch(approveProduct(id));
    if (approveProduct.fulfilled.match(res)) {
      toast.success("Product approved for marketplace listing!");
      dispatch(fetchProducts());
    } else {
      toast.error(res.payload || "Failed to approve product.");
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      toast.error("Rejection reason is required.");
      return;
    }

    const res = await dispatch(rejectProduct({ id: rejectModalId, reason: rejectionReason.trim() }));
    if (rejectProduct.fulfilled.match(res)) {
      toast.success("Product rejected.");
      setRejectModalId(null);
      setRejectionReason("");
      dispatch(fetchProducts());
    } else {
      toast.error(res.payload || "Failed to reject product.");
    }
  };

  const handleToggleHide = async (id) => {
    const res = await dispatch(toggleHideProduct(id));
    if (toggleHideProduct.fulfilled.match(res)) {
      toast.success(`Product status updated.`);
      dispatch(fetchProducts());
    }
  };

  const handleToggleFeatured = async (id) => {
    const res = await dispatch(toggleFeaturedProduct(id));
    if (toggleFeaturedProduct.fulfilled.match(res)) {
      toast.success(`Featured status updated.`);
      dispatch(fetchProducts());
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    const res = await dispatch(deleteProduct(deleteConfirmId));
    if (deleteProduct.fulfilled.match(res)) {
      toast.success("Product deleted permanently.");
      setDeleteConfirmId(null);
      dispatch(fetchProducts());
    } else {
      toast.error(res.payload || "Failed to delete product.");
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.brand?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 fade-in">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <FiBox /> Admin Moderation
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">
            Platform Product Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review vendor submissions, approve/reject listings, feature products & manage visibility.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-md w-full">
          <input
            type="text"
            placeholder="Search all products or brands..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
          />
          <FiSearch className="absolute left-3.5 top-3 text-slate-400" />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {["all", "pending", "approved", "rejected", "hidden"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                statusFilter === status
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 font-medium text-sm">Loading all platform products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <FiBox className="text-4xl text-slate-300 mx-auto mb-3" />
            <h3 className="font-heading font-bold text-slate-800 text-lg">No Products Found</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Product</th>
                  <th className="py-3.5 px-4">Vendor / Store</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4 text-center">Featured</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-6 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((prod) => (
                  <tr key={prod._id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Thumbnail & Title */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {prod.thumbnail ? (
                            <img src={prod.thumbnail} alt={prod.name} className="w-full h-full object-cover" />
                          ) : (
                            <FiImage className="text-slate-400 text-lg" />
                          )}
                        </div>
                        <div>
                          <p className="font-heading font-bold text-slate-900 text-sm line-clamp-1">{prod.name}</p>
                          <p className="text-xs text-slate-400 font-mono">Stock: {prod.stock}</p>
                        </div>
                      </div>
                    </td>

                    {/* Vendor */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-xs text-slate-700 font-semibold">
                        <FiBriefcase className="text-indigo-600" />
                        {prod.seller?.storeName || `${prod.seller?.firstName || "Unknown"}`}
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                      {prod.category?.name || "General"}
                    </td>

                    {/* Price */}
                    <td className="py-3.5 px-4 font-bold text-slate-900 text-xs">
                      ₹{prod.price.toLocaleString("en-IN")}
                    </td>

                    {/* Featured Switch */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleFeatured(prod._id)}
                        className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                          prod.isFeatured
                            ? "bg-amber-100 text-amber-700 font-bold text-xs"
                            : "bg-slate-100 text-slate-400 hover:text-amber-500"
                        }`}
                        title="Toggle Featured"
                      >
                        <FiStar className={prod.isFeatured ? "fill-amber-500 text-amber-500" : ""} />
                      </button>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          prod.status === "approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : prod.status === "pending"
                            ? "bg-amber-50 text-amber-700"
                            : prod.status === "rejected"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {prod.status}
                      </span>
                    </td>

                    {/* Moderation Actions */}
                    <td className="py-3.5 px-6 text-right space-x-1">
                      
                      {/* Approve Button */}
                      {prod.status !== "approved" && (
                        <button
                          onClick={() => handleApprove(prod._id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
                          title="Approve Product"
                        >
                          <FiCheckCircle className="inline mr-1" /> Approve
                        </button>
                      )}

                      {/* Reject Button */}
                      {prod.status !== "rejected" && (
                        <button
                          onClick={() => {
                            setRejectModalId(prod._id);
                            setRejectionReason("");
                          }}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold transition-all"
                          title="Reject Product"
                        >
                          <FiXCircle className="inline mr-1" /> Reject
                        </button>
                      )}

                      {/* Hide/Restore Toggle */}
                      <button
                        onClick={() => handleToggleHide(prod._id)}
                        className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg"
                        title={prod.status === "hidden" ? "Restore Product" : "Hide Product"}
                      >
                        {prod.status === "hidden" ? <FiEye className="text-base" /> : <FiEyeOff className="text-base" />}
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => setDeleteConfirmId(prod._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                        title="Delete Product"
                      >
                        <FiTrash2 className="text-base" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-lg text-slate-900">Reject Product Listing</h3>
              <button onClick={() => setRejectModalId(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <FiX className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <div>
                <label className="form-label">Reason for Rejection (sent to vendor)</label>
                <textarea
                  rows="3"
                  placeholder="e.g. Incomplete specifications, blurry image, or price error..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="form-input"
                  required
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejectModalId(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-rose-200"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 border border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mx-auto">
              <FiTrash2 />
            </div>
            <h3 className="font-heading font-extrabold text-lg text-slate-900">Delete Product?</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to delete this product? Action cannot be undone.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-rose-200 transition-all"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;
