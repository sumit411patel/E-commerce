/**
 * @file OrderSuccessPage.jsx
 * @description Order Confirmation Page after successful payment or placement.
 */

import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../services/api";
import { FiCheckCircle, FiPackage, FiTruck, FiArrowRight, FiMapPin, FiCalendar } from "react-icons/fi";

const OrderSuccessPage = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await api.get(`/orders/${orderId}`);
        setOrder(res.data.data.order);
      } catch {
        // Fallback placeholder
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 fade-in space-y-8">
      
      {/* Top Banner */}
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-4xl mx-auto">
          <FiCheckCircle />
        </div>

        <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 font-extrabold text-xs rounded-full uppercase tracking-wider">
          Payment & Order Confirmed
        </span>

        <h1 className="font-heading font-black text-3xl text-slate-900">
          Thank You For Your Order!
        </h1>

        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Your order has been received and confirmed. A confirmation receipt has been sent to your registered email address.
        </p>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 inline-block font-mono text-xs font-bold text-slate-800 select-all">
          Order Number: {order?.orderNumber || `ORD-${orderId?.substring(0, 8).toUpperCase()}`}
        </div>
      </div>

      {/* Details Box */}
      {order && (
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <FiPackage className="text-indigo-600" /> Order Receipt Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                <FiMapPin className="text-indigo-600" /> Delivery Address
              </span>
              <p className="font-bold text-slate-900 mt-1">{order.shippingAddress?.fullName}</p>
              <p className="text-slate-600">{order.shippingAddress?.addressLine1}</p>
              <p className="text-slate-600">{order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.pincode}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                <FiCalendar className="text-indigo-600" /> Estimated Delivery
              </span>
              <p className="font-bold text-slate-900 text-sm mt-1">3 - 5 Business Days</p>
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold uppercase text-[10px]">
                Payment: {order.payment?.method?.toUpperCase()} (PAID)
              </span>
            </div>
          </div>

          {/* Items Purchased */}
          <div className="space-y-3 pt-2">
            <h4 className="font-heading font-bold text-slate-900 text-sm">Items Ordered</h4>
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
              {order.items?.map((item) => (
                <div key={item._id} className="p-3.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900">{item.quantity}x</span>
                    <span className="font-semibold text-slate-800">{item.name}</span>
                  </div>
                  <span className="font-bold text-slate-900 font-mono">
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <div className="flex items-baseline justify-between pt-4 border-t border-slate-100">
            <span className="font-heading font-extrabold text-slate-900 text-base">Total Amount Paid</span>
            <span className="font-heading font-black text-2xl text-indigo-600">
              ₹{order.grandTotal?.toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
        <Link
          to="/customer/orders"
          className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-2xl shadow-lg shadow-indigo-200 text-center"
        >
          View My Orders & Track Status
        </Link>
        <Link
          to="/products"
          className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl text-center"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
