/**
 * @file AdminOrdersPage.jsx
 * @description Admin Master Order Control Page.
 * Displays Customer Name, Salesperson Names, full order details, and read-only status (Admin cannot change order status).
 */

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllOrdersAdmin } from "../../redux/slices/orderSlice";
import Pagination from "../../components/common/Pagination";
import {
  FiPackage,
  FiSearch,
  FiEye,
  FiX,
  FiMapPin,
  FiUser,
  FiBriefcase,
  FiCreditCard
} from "react-icons/fi";

const AdminOrdersPage = () => {
  const dispatch = useDispatch();
  const { adminOrders: orders, pagination, loading } = useSelector((state) => state.orders);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all"); // "all", "unpaid", "paid"
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    dispatch(fetchAllOrdersAdmin());
  }, [dispatch]);

  const handleOpenModal = (order) => {
    setSelectedOrder(order);
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.shippingAddress?.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    const matchesPayment =
      paymentFilter === "all" ||
      (paymentFilter === "unpaid" && o.payment?.status !== "paid") ||
      (paymentFilter === "paid" && o.payment?.status === "paid");
    return matchesSearch && matchesStatus && matchesPayment;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 fade-in">
      
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <FiPackage /> Master Order Details (Admin View Only)
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">
            Platform Orders Directory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            View full order details, customer info & salesperson breakdowns.
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-md w-full">
          <input
            type="text"
            placeholder="Search by order # or customer name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
          />
          <FiSearch className="absolute left-3.5 top-3 text-slate-400" />
        </div>

        {/* Payment Status Filter Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setPaymentFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              paymentFilter === "all" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setPaymentFilter("unpaid")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              paymentFilter === "unpaid" ? "bg-amber-500 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Unpaid Only
          </button>
          <button
            onClick={() => setPaymentFilter("paid")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              paymentFilter === "paid" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Paid Only
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {["all", "pending", "confirmed", "packed", "shipped", "delivered", "cancelled"].map((status) => (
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

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 font-medium text-sm">Loading all platform orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FiPackage className="text-4xl text-slate-300 mx-auto" />
            <h3 className="font-heading font-extrabold text-lg text-slate-800">No Orders Found</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Order #</th>
                  <th className="py-3.5 px-4">Customer Name</th>
                  <th className="py-3.5 px-4">Salesperson (Vendor)</th>
                  <th className="py-3.5 px-4">Grand Total</th>
                  <th className="py-3.5 px-4 text-center">Payment Status</th>
                  <th className="py-3.5 px-4 text-center">Order Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((order) => {
                  const vendorNames = Array.from(
                    new Set(order.items?.map((i) => i.seller?.storeName || i.seller?.firstName || "Direct Admin Sales").filter(Boolean))
                  ).join(", ");

                  const isPaid = order.payment?.status === "paid";

                  return (
                    <tr key={order._id} className="hover:bg-slate-50/80 transition-colors">
                      
                      {/* Order Number & Date */}
                      <td className="py-3.5 px-6 font-mono text-xs font-bold text-slate-900">
                        {order.orderNumber}
                        <span className="block text-[11px] font-normal text-slate-400 font-sans mt-0.5">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </td>

                      {/* Customer Name */}
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 text-xs flex items-center gap-1">
                          <FiUser className="text-indigo-600" /> {order.shippingAddress?.fullName || order.customer?.firstName || "Customer"}
                        </p>
                        <p className="text-[11px] text-slate-500">{order.shippingAddress?.city}, {order.shippingAddress?.pincode}</p>
                      </td>

                      {/* Salesperson (Vendor) Name */}
                      <td className="py-3.5 px-4 text-xs font-semibold text-purple-700">
                        <span className="flex items-center gap-1">
                          <FiBriefcase className="text-purple-600" /> {vendorNames || "General Vendor"}
                        </span>
                      </td>

                      {/* Grand Total */}
                      <td className="py-3.5 px-4 font-bold text-slate-900 font-mono text-xs">
                        ₹{order.grandTotal?.toLocaleString("en-IN")}
                      </td>

                      {/* Payment Status Badge */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          isPaid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"
                        }`}>
                          {order.payment?.status || "Pending"}
                        </span>
                      </td>

                      {/* Order Status Badge */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-indigo-700 uppercase">
                          {order.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-6 text-right">
                        <button
                          onClick={() => handleOpenModal(order)}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer flex items-center gap-1.5 ml-auto"
                        >
                          <FiEye /> View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination pagination={pagination} onPageChange={(p) => dispatch(fetchAllOrdersAdmin({ page: p }))} />

      {/* Read-Only Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 space-y-5 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-heading font-extrabold text-xl text-slate-900">
                  Order Details #{selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-400">Placed on {new Date(selectedOrder.createdAt).toLocaleString()}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Grid: Customer, Address & Payment Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                <span className="font-bold text-slate-800 flex items-center gap-1.5 text-sm">
                  <FiMapPin className="text-indigo-600" /> Shipping & Customer Details
                </span>
                <p className="font-extrabold text-slate-900">{selectedOrder.shippingAddress?.fullName}</p>
                <p className="text-slate-600">Phone: {selectedOrder.shippingAddress?.phone}</p>
                <p className="text-slate-600">{selectedOrder.shippingAddress?.addressLine1}</p>
                <p className="text-slate-600">{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} - <strong className="font-mono">{selectedOrder.shippingAddress?.pincode}</strong></p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                <span className="font-bold text-slate-800 flex items-center gap-1.5 text-sm">
                  <FiCreditCard className="text-emerald-600" /> Payment Summary
                </span>
                <p className="flex justify-between">
                  <span>Method:</span>
                  <strong className="uppercase text-slate-900">{selectedOrder.payment?.method || selectedOrder.paymentMethod || "Razorpay"}</strong>
                </p>
                <p className="flex justify-between">
                  <span>Payment Status:</span>
                  <strong className={`uppercase ${selectedOrder.payment?.status === "paid" ? "text-emerald-600" : "text-amber-600"}`}>
                    {selectedOrder.payment?.status || "Pending"}
                  </strong>
                </p>
                <p className="flex justify-between">
                  <span>Order Status:</span>
                  <strong className="uppercase text-indigo-600">{selectedOrder.status}</strong>
                </p>
                <p className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                  <span className="font-bold text-slate-900">Grand Total:</span>
                  <strong className="font-mono font-extrabold text-indigo-600">₹{selectedOrder.grandTotal?.toLocaleString("en-IN")}</strong>
                </p>
              </div>
            </div>

            {/* Purchased Items & Vendors */}
            <div className="space-y-3">
              <h4 className="font-heading font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                Purchased Items & Vendors
              </h4>
              <div className="space-y-3">
                {selectedOrder.items?.map((item) => (
                  <div key={item._id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h5 className="font-heading font-extrabold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                          <span>{item.name}</span>
                          {item.variantName && (
                            <span className="text-indigo-600 font-extrabold bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100 text-xs">
                              ({item.variantName})
                            </span>
                          )}
                        </h5>
                        <p className="text-xs text-slate-500 font-medium mt-1">
                          Qty: {item.quantity} • Unit Price: ₹{item.price.toLocaleString("en-IN")}
                        </p>
                        <p className="text-xs font-bold text-purple-600 mt-1">
                          Salesperson: {item.seller?.storeName || item.seller?.firstName || "Admin"}
                        </p>
                      </div>

                      <div className="text-right flex flex-col items-end gap-1">
                        <span className="font-mono font-black text-slate-900 text-base">
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </span>
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-100 tracking-wider">
                          ITEM STATUS: {item.itemStatus?.toUpperCase() || selectedOrder.status?.toUpperCase() || "PENDING"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
