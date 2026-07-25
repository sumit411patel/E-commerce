/**
 * @file CustomerOrdersPage.jsx
 * @description Customer Order History Page with Order Details Modal & Order Cancellation.
 */

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyOrders, cancelOrder } from "../../redux/slices/orderSlice";
import Pagination from "../../components/common/Pagination";
import { toast } from "react-hot-toast";
import {
  FiPackage,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiTruck,
  FiEye,
  FiX,
  FiMapPin,
  FiCalendar
} from "react-icons/fi";

const CustomerOrdersPage = () => {
  const dispatch = useDispatch();
  const { myOrders: orders, pagination, loading } = useSelector((state) => state.orders);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelModalId, setCancelModalId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    dispatch(fetchMyOrders());
  }, [dispatch]);

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(cancelOrder({ id: cancelModalId, reason: cancelReason }));
    if (cancelOrder.fulfilled.match(res)) {
      toast.success("Order cancelled. Refund initiated if paid online.");
      setCancelModalId(null);
      setCancelReason("");
      dispatch(fetchMyOrders());
    } else {
      toast.error(res.payload || "Failed to cancel order.");
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "confirmed":
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100"><FiCheckCircle /> Confirmed</span>;
      case "packed":
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-100"><FiPackage /> Packed</span>;
      case "shipped":
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100"><FiTruck /> Out for Delivery</span>;
      case "delivered":
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100"><FiCheckCircle /> Delivered</span>;
      case "cancelled":
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100"><FiXCircle /> Cancelled</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100"><FiClock /> Pending</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900 flex items-center gap-2">
            <FiPackage className="text-indigo-600" /> My Order History
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track past orders, view delivery receipts, or cancel active orders
          </p>
        </div>
      </div>

      {/* Orders List */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 font-medium text-sm">Loading your orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <FiPackage className="text-4xl text-slate-300 mx-auto" />
            <h3 className="font-heading font-extrabold text-xl text-slate-800">No Orders Placed Yet</h3>
            <p className="text-xs text-slate-500">Your completed purchases will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {orders.map((order) => (
              <div key={order._id} className="p-6 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                
                {/* Order Summary */}
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-sm text-slate-900">{order.orderNumber}</span>
                    {getStatusBadge(order.status)}
                  </div>
                  <p className="text-xs text-slate-500">
                    Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                  <p className="text-xs text-slate-600 font-semibold mt-1">
                    {order.items.length} item(s) • Total: <span className="font-bold text-slate-900 font-mono">₹{order.grandTotal?.toLocaleString("en-IN")}</span>
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    <FiEye /> View Details
                  </button>

                  {/* Cancel Button ONLY IF order.status === "pending" */}
                  {order.status === "pending" && (
                    <button
                      onClick={() => {
                        setCancelModalId(order._id);
                        setCancelReason("");
                      }}
                      className="flex items-center gap-1 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                    >
                      <FiXCircle /> Cancel Order
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Pagination pagination={pagination} onPageChange={(p) => dispatch(fetchMyOrders({ page: p }))} />

      {/* Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 space-y-5 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900">
                  Order #{selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-400">Placed on {new Date(selectedOrder.createdAt).toLocaleString()}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Address & Payment Info */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1"><FiMapPin /> Delivery Address</span>
                <p className="font-semibold text-slate-900">{selectedOrder.shippingAddress?.fullName}</p>
                <p className="text-slate-500">{selectedOrder.shippingAddress?.addressLine1}, {selectedOrder.shippingAddress?.city}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1"><FiCalendar /> Payment & Status</span>
                <p className="font-semibold text-slate-900 uppercase">Method: {selectedOrder.payment?.method || selectedOrder.paymentMethod || "COD"}</p>
                <p className="text-slate-500">Status: <span className="font-bold uppercase text-emerald-600">{selectedOrder.payment?.status || "Pending"}</span></p>
                {selectedOrder.trackingNumber && (
                  <p className="text-indigo-600 font-bold font-mono mt-1">Tracking: {selectedOrder.trackingNumber}</p>
                )}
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
                          ITEM STATUS: {item.itemStatus?.toUpperCase() || selectedOrder.status?.toUpperCase() || "PENDING"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="font-heading font-extrabold text-slate-900 text-sm">Grand Total</span>
              <span className="font-heading font-black text-xl text-indigo-600">₹{selectedOrder.grandTotal?.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Reason Modal */}
      {cancelModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-slate-100">
            <h3 className="font-heading font-extrabold text-lg text-slate-900">Cancel Order?</h3>
            <form onSubmit={handleCancelSubmit} className="space-y-3 text-xs">
              <textarea
                rows="3"
                placeholder="Reason for cancellation (optional)..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="form-input text-xs"
              ></textarea>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCancelModalId(null)} className="px-3 py-1.5 font-semibold text-slate-600">Close</button>
                <button type="submit" className="px-4 py-1.5 bg-rose-600 text-white font-bold rounded-xl shadow-md">Confirm Cancellation</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerOrdersPage;
