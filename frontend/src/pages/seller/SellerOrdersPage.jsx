/**
 * @file SellerOrdersPage.jsx
 * @description Sales Person (Vendor) Orders Management Page.
 * Vendors view orders for THEIR products ONLY, view full order/address/payment details via View More modal, and update per-item fulfillment status.
 */

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchVendorOrders, updateVendorItemStatus } from "../../redux/slices/orderSlice";
import Pagination from "../../components/common/Pagination";
import { toast } from "react-hot-toast";
import {
  FiBriefcase,
  FiPackage,
  FiTruck,
  FiCheckCircle,
  FiClock,
  FiMapPin,
  FiEye,
  FiX,
  FiCreditCard,
  FiUser,
  FiPhone,
  FiDollarSign
} from "react-icons/fi";

const SellerOrdersPage = () => {
  const dispatch = useDispatch();
  const { vendorOrders: orders, pagination, loading } = useSelector((state) => state.orders);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    dispatch(fetchVendorOrders());
  }, [dispatch]);

  const handleStatusChange = async (orderId, itemId, newStatus) => {
    const res = await dispatch(updateVendorItemStatus({ orderId, itemId, itemStatus: newStatus }));
    if (updateVendorItemStatus.fulfilled.match(res)) {
      toast.success("Item status updated!");
      dispatch(fetchVendorOrders());
    } else {
      toast.error(res.payload || "Failed to update item status.");
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 fade-in">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-indigo-900/40 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-extrabold uppercase tracking-widest mb-1">
            <FiBriefcase /> Vendor Order Fulfillment
          </div>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
            My Store Orders
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1">
            Fulfill and update status for orders containing your products
          </p>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 font-medium text-sm">Loading store orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FiPackage className="text-4xl text-slate-300 mx-auto" />
            <h3 className="font-heading font-extrabold text-lg text-slate-800">No Store Orders Yet</h3>
            <p className="text-xs text-slate-500">Orders placed for your items will appear here for fulfillment.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {orders.map((order) => (
              <div key={order._id} className="p-6 space-y-4 hover:bg-slate-50/50 transition-colors">
                
                {/* Order Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono font-extrabold text-slate-900 text-sm">{order.orderNumber}</span>
                    <span className="text-xs text-slate-400 ml-3">
                      Ordered: {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                      <FiCheckCircle className="text-xs" /> {order.payment?.status || order.paymentInfo?.status || "paid"} ({order.payment?.method || order.paymentInfo?.method || "razorpay"})
                    </span>

                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <FiMapPin className="text-indigo-600" />
                      <span>Customer: <strong className="text-slate-900">{order.shippingAddress?.fullName}</strong> ({order.shippingAddress?.city}, {order.shippingAddress?.pincode})</span>
                    </div>

                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                    >
                      <FiEye className="text-sm" /> View More
                    </button>
                  </div>
                </div>

                {/* Store Items List */}
                <div className="space-y-3">
                  {order.items?.map((item) => (
                    <div key={item._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
                      <div>
                        <p className="font-heading font-extrabold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                          <span>{item.name}</span>
                          {item.variantName && (
                            <span className="text-indigo-600 font-extrabold bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100 text-xs">
                              ({item.variantName})
                            </span>
                          )}
                        </p>
                        <p className="text-slate-500 mt-0.5">Qty: {item.quantity} • Unit Price: ₹{item.price.toLocaleString("en-IN")} • Total: <strong className="text-slate-900 font-mono">₹{(item.price * item.quantity).toLocaleString("en-IN")}</strong></p>
                      </div>

                      {/* Status Selector */}
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-500">Fulfillment Status:</span>
                        <select
                          value={item.itemStatus || "pending"}
                          onChange={(e) => handleStatusChange(order._id, item._id, e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-bold text-xs text-indigo-700 focus:outline-none cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="packed">Packed</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Pagination pagination={pagination} onPageChange={(p) => dispatch(fetchVendorOrders({ page: p }))} />

      {/* View More Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 space-y-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-indigo-600 font-bold text-xs uppercase tracking-wider block">Order Details</span>
                <h3 className="font-heading font-extrabold text-xl text-slate-900">
                  {selectedOrder.orderNumber}
                </h3>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Grid: Address & Payment Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              
              {/* Shipping Address Box */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <h4 className="font-heading font-extrabold text-slate-900 flex items-center gap-1.5 text-sm">
                  <FiMapPin className="text-indigo-600" /> Delivery Address
                </h4>
                <div className="text-slate-600 space-y-1 leading-relaxed">
                  <p className="font-bold text-slate-900 flex items-center gap-1">
                    <FiUser className="text-slate-400" /> {selectedOrder.shippingAddress?.fullName}
                  </p>
                  <p className="flex items-center gap-1">
                    <FiPhone className="text-slate-400" /> {selectedOrder.shippingAddress?.phone}
                  </p>
                  <p>{selectedOrder.shippingAddress?.addressLine1}</p>
                  {selectedOrder.shippingAddress?.addressLine2 && <p>{selectedOrder.shippingAddress?.addressLine2}</p>}
                  <p>{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} - <strong className="font-mono">{selectedOrder.shippingAddress?.pincode}</strong></p>
                  <p className="font-semibold text-slate-700">{selectedOrder.shippingAddress?.country || "India"}</p>
                </div>
              </div>

              {/* Payment Details Box */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <h4 className="font-heading font-extrabold text-slate-900 flex items-center gap-1.5 text-sm">
                  <FiCreditCard className="text-emerald-600" /> Payment & Order Summary
                </h4>
                <div className="text-slate-600 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Payment Method:</span>
                    <strong className="text-slate-900 uppercase">
                      {selectedOrder.payment?.method || selectedOrder.paymentInfo?.method || selectedOrder.paymentMethod || "razorpay"}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment Status:</span>
                    <span className={`font-extrabold px-2 py-0.5 rounded-md text-[10px] uppercase ${
                      (selectedOrder.payment?.status || selectedOrder.paymentInfo?.status) === "paid"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : "bg-amber-100 text-amber-800 border border-amber-200"
                    }`}>
                      {selectedOrder.payment?.status || selectedOrder.paymentInfo?.status || "paid"}
                    </span>
                  </div>
                  {(selectedOrder.payment?.razorpayPaymentId || selectedOrder.paymentInfo?.razorpayPaymentId) && (
                    <div className="flex justify-between font-mono text-[11px]">
                      <span>Payment ID:</span>
                      <strong className="text-slate-800 truncate max-w-[150px]">
                        {selectedOrder.payment?.razorpayPaymentId || selectedOrder.paymentInfo?.razorpayPaymentId}
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                    <span className="font-bold text-slate-900">Grand Total:</span>
                    <strong className="font-mono font-extrabold text-indigo-600">₹{(selectedOrder.grandTotal || selectedOrder.totalAmount || 0).toLocaleString("en-IN")}</strong>
                  </div>
                </div>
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
                        {item.seller?.storeName && (
                          <p className="text-xs font-bold text-purple-600 mt-1">
                            Salesperson: {item.seller.storeName}
                          </p>
                        )}
                      </div>

                      <div className="text-right flex flex-col items-end gap-1">
                        <span className="font-mono font-black text-slate-900 text-base">
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </span>
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-100 tracking-wider">
                          ITEM STATUS: {item.itemStatus?.toUpperCase() || "PENDING"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SellerOrdersPage;
