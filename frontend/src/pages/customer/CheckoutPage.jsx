/**
 * @file CheckoutPage.jsx
 * @description Inline Auth Checkout Workflow with Address Selection, State Shipping calculation (INR), Razorpay Payment popup slide, and Unpaid order flow.
 */

import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchCart, clearCart } from "../../redux/slices/cartSlice";
import { setCredentials } from "../../redux/slices/authSlice";
import addressService from "../../services/addressService";
import paymentService from "../../services/paymentService";
import api from "../../services/api";
import { syncGuestItems } from "../../utils/guestSync.util";
import { toast } from "react-hot-toast";
import {
  FiMapPin,
  FiCreditCard,
  FiShield,
  FiLock,
  FiPlus,
  FiArrowRight,
  FiChevronRight,
  FiUser,
  FiMail,
  FiKey,
  FiPhone,
  FiCheckCircle
} from "react-icons/fi";

import SearchableCitySelect from "../../components/common/SearchableCitySelect";

const CheckoutPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { cart, summary, loading: cartLoading } = useSelector((state) => state.cart);

  // Inline Auth State
  const [authTab, setAuthTab] = useState("login"); // 'login' | 'register'
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authFirstName, setAuthFirstName] = useState("");
  const [authLastName, setAuthLastName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Checkout State
  const [addresses, setAddresses] = useState([]);
  const [locations, setLocations] = useState({});
  const [statesList, setStatesList] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  // State-wise Shipping Charge State
  const [stateShippingCharge, setStateShippingCharge] = useState(0);

  // Address form modal
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newAddressLine1, setNewAddressLine1] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newState, setNewState] = useState("");
  const [newPincode, setNewPincode] = useState("");

  useEffect(() => {
    dispatch(fetchCart());
    if (isAuthenticated) {
      loadAddresses();
    }
  }, [dispatch, isAuthenticated]);

  const loadAddresses = async () => {
    try {
      const [addrRes, locRes] = await Promise.all([
        addressService.getAddresses(),
        api.get("/locations"),
      ]);
      const addrs = addrRes.data.addresses || [];
      setAddresses(addrs);
      const defaultAddr = addrs.find((a) => a.isDefault) || addrs[0];
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr._id);
        fetchStateShipping(defaultAddr.state);
      }

      const grouped = locRes.data.data.grouped || {};
      setLocations(grouped);
      const stList = Object.keys(grouped);
      setStatesList(stList);
      if (stList.length > 0) {
        setNewState(stList[0]);
        setNewCity((grouped[stList[0]] || [])[0] || "");
      }
    } catch {
      // Ignore
    }
  };

  const fetchStateShipping = async (stateName) => {
    if (!stateName) return;
    try {
      const res = await api.get(`/cart?state=${encodeURIComponent(stateName)}`);
      if (res.data?.data?.summary) {
        setStateShippingCharge(res.data.data.summary.shipping || 0);
      }
    } catch {
      setStateShippingCharge(0);
    }
  };

  const handleSelectAddress = (addr) => {
    setSelectedAddressId(addr._id);
    fetchStateShipping(addr.state);
  };

  // Inline Login Handler
  const handleInlineLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await api.post("/auth/login", {
        email: authEmail.trim(),
        password: authPassword,
      });
      const { token, user: loggedUser } = res.data;
      dispatch(setCredentials({ token, user: loggedUser }));
      toast.success(`Welcome back, ${loggedUser.firstName}!`);
      await syncGuestItems(loggedUser.role);
      dispatch(fetchCart());
      await loadAddresses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Inline Register Handler
  const handleInlineRegister = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await api.post("/auth/register", {
        firstName: authFirstName.trim(),
        lastName: authLastName.trim(),
        email: authEmail.trim(),
        password: authPassword,
        phone: authPhone.trim(),
        role: "customer",
      });
      const { token, user: regUser } = res.data;
      dispatch(setCredentials({ token, user: regUser }));
      toast.success(`Account created! Welcome, ${regUser.firstName}!`);
      await syncGuestItems(regUser.role);
      dispatch(fetchCart());
      await loadAddresses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleInlineStateChange = (st) => {
    setNewState(st);
    const available = locations[st] || [];
    setNewCity(available.length > 0 ? available[0] : "");
  };

  const handleAddInlineAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await addressService.addAddress({
        label: "Home",
        fullName: newFullName,
        phone: newPhone,
        addressLine1: newAddressLine1,
        city: newCity,
        state: newState,
        pincode: newPincode,
        isDefault: true,
      });
      toast.success("New address saved!");
      setShowAddressForm(false);
      await loadAddresses();
      const newAddr = res.data.address;
      setSelectedAddressId(newAddr._id);
      fetchStateShipping(newAddr.state);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add address.");
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error("Please select or add a delivery address.");
      return;
    }

    if (!cart || !cart.items || cart.items.length === 0) {
      toast.error("Your cart is empty.");
      navigate("/products");
      return;
    }

    setProcessing(true);

    try {
      // 1) Create UNPAID order on backend & Razorpay order instance
      const res = await api.post("/payments/create-unpaid-order", {
        addressId: selectedAddressId,
        customerNotes,
      });

      const { orderId, razorpayOrderId, keyId, amount, currency } = res.data.data;

      // 2) Popup Razorpay Payment Slide
      if (window.Razorpay) {
        const options = {
          key: keyId,
          amount: amount,
          currency: currency || "INR",
          name: "E-Commerce Store",
          description: "Order Payment",
          order_id: razorpayOrderId,
          handler: async function (response) {
            await finalizePayment({
              orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
          },
          modal: {
            ondismiss: function () {
              setProcessing(false);
              toast.error("Payment modal closed. Your order remains unpaid in system.");
            },
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        // Fallback test verification if Razorpay JS SDK script fails to load
        await finalizePayment({
          orderId,
          razorpayOrderId,
          razorpayPaymentId: `pay_mock_${Date.now()}`,
          razorpaySignature: `sig_mock_${Date.now()}`,
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Order placement failed.");
      setProcessing(false);
    }
  };

  const finalizePayment = async (params) => {
    try {
      const res = await api.post("/payments/verify-payment", params);
      toast.success("Payment successful! Order confirmed. 🎉");
      dispatch(clearCart());
      navigate(`/order-success/${res.data.data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment verification failed.");
    } finally {
      setProcessing(false);
    }
  };

  const items = cart?.items || [];
  const subtotal = summary?.subtotal || cart?.subtotal || 0;
  const shipping = stateShippingCharge;
  const grandTotal = subtotal + shipping;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-8">
      
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
        <Link to="/" className="hover:text-indigo-600">Home</Link>
        <FiChevronRight />
        <Link to="/cart" className="hover:text-indigo-600">Cart</Link>
        <FiChevronRight />
        <span className="text-slate-900 font-bold">Secure Checkout</span>
      </div>

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-indigo-900/40 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-extrabold uppercase tracking-widest mb-1">
            <FiLock /> 256-Bit Encrypted Razorpay Checkout
          </div>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
            Checkout & Order Payment
          </h1>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-indigo-900/60 px-4 py-2 rounded-2xl text-xs font-bold border border-indigo-700/50">
          <FiShield className="text-emerald-400 text-lg" /> Only Razorpay Accepted
        </div>
      </div>

      {/* Main Checkout Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* REQUIREMENT 5: INLINE AUTHENTICATION IF NOT LOGGED IN */}
          {!isAuthenticated ? (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <div className="text-center max-w-md mx-auto space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl mx-auto font-bold">
                  <FiUser />
                </div>
                <h2 className="font-heading font-extrabold text-xl text-slate-900">
                  Please Log In or Register to Checkout
                </h2>
                <p className="text-xs text-slate-500">
                  Complete your login directly on this checkout page without leaving your cart.
                </p>
              </div>

              {/* Tabs */}
              <div className="flex items-center justify-center gap-2 max-w-sm mx-auto p-1 bg-slate-100 rounded-2xl">
                <button
                  onClick={() => setAuthTab("login")}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    authTab === "login" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Log In
                </button>
                <button
                  onClick={() => setAuthTab("register")}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    authTab === "register" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Register Account
                </button>
              </div>

              {/* Inline Login Form */}
              {authTab === "login" ? (
                <form onSubmit={handleInlineLogin} className="max-w-md mx-auto space-y-4 text-xs">
                  <div>
                    <label className="form-label">Email Address *</label>
                    <div className="relative">
                      <input
                        type="email"
                        placeholder="name@example.com"
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        className="form-input text-xs pl-10"
                        required
                      />
                      <FiMail className="absolute left-3.5 top-3 text-slate-400" />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Password *</label>
                    <div className="relative">
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        className="form-input text-xs pl-10"
                        required
                      />
                      <FiKey className="absolute left-3.5 top-3 text-slate-400" />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {authLoading ? "Logging in..." : "Log In & Continue Checkout"}
                  </button>
                </form>
              ) : (
                /* Inline Register Form */
                <form onSubmit={handleInlineRegister} className="max-w-md mx-auto space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="form-label">First Name *</label>
                      <input
                        type="text"
                        placeholder="John"
                        value={authFirstName}
                        onChange={(e) => setAuthFirstName(e.target.value)}
                        className="form-input text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="form-label">Last Name *</label>
                      <input
                        type="text"
                        placeholder="Doe"
                        value={authLastName}
                        onChange={(e) => setAuthLastName(e.target.value)}
                        className="form-input text-xs"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Email Address *</label>
                    <input
                      type="email"
                      placeholder="name@example.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="form-input text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Phone Number *</label>
                    <input
                      type="text"
                      placeholder="9876543210"
                      maxLength="10"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value.replace(/\D/g, ""))}
                      className="form-input text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Password (Min 8 characters) *</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="form-input text-xs"
                      required
                      minLength="8"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {authLoading ? "Creating Account..." : "Register & Continue Checkout"}
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* STEP 1: DELIVERY ADDRESS SELECTION */
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-heading font-extrabold text-lg text-slate-900 flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                  Delivery Address
                </h2>
                <button
                  onClick={() => setShowAddressForm(!showAddressForm)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                >
                  <FiPlus /> Add Address
                </button>
              </div>

              {/* Inline Address Form */}
              {showAddressForm && (
                <form onSubmit={handleAddInlineAddress} className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-3 text-xs">
                  <p className="font-bold text-indigo-900 uppercase">Quick Add Delivery Address</p>
                  <div className="grid grid-cols-2 gap-3">
                    <input type="text" placeholder="Full Name *" value={newFullName} onChange={(e) => setNewFullName(e.target.value)} className="form-input text-xs" required />
                    <input
                      type="text"
                      placeholder="Phone (10 Digits) *"
                      maxLength="10"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ""))}
                      className="form-input text-xs"
                      required
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Address Line 1 (Min 30 Chars) *"
                    minLength="30"
                    value={newAddressLine1}
                    onChange={(e) => setNewAddressLine1(e.target.value)}
                    className="form-input text-xs"
                    required
                  />
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <select
                        value={newState}
                        onChange={(e) => handleInlineStateChange(e.target.value)}
                        className="form-input text-xs"
                        required
                      >
                        {statesList.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <SearchableCitySelect
                        cities={locations[newState] || []}
                        value={newCity}
                        onChange={setNewCity}
                        disabled={!newState || (locations[newState] || []).length === 0}
                      />
                    </div>
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Pincode (6 Digits) *"
                      maxLength="6"
                      value={newPincode}
                      onChange={(e) => setNewPincode(e.target.value.replace(/\D/g, ""))}
                      className="form-input text-xs"
                      required
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl cursor-pointer">Save & Select Address</button>
                </form>
              )}

              {/* Addresses List */}
              {addresses.length === 0 ? (
                <div className="text-center py-6 space-y-3">
                  <p className="text-xs text-slate-500 font-medium">No delivery address found on your account.</p>
                  <button
                    onClick={() => setShowAddressForm(true)}
                    className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer"
                  >
                    Add Address Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <label
                      key={addr._id}
                      onClick={() => handleSelectAddress(addr)}
                      className={`p-4 rounded-2xl border-2 transition-all cursor-pointer block ${
                        selectedAddressId === addr._id
                          ? "border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-100"
                          : "border-slate-100 hover:border-slate-200 bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="selectedAddress"
                            checked={selectedAddressId === addr._id}
                            onChange={() => handleSelectAddress(addr)}
                            className="text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="font-heading font-bold text-slate-900 text-sm">{addr.fullName}</span>
                        </div>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {addr.label}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 mt-2 pl-6 space-y-0.5 leading-relaxed">
                        <p>{addr.addressLine1}</p>
                        <p>{addr.city}, <strong className="text-indigo-700">{addr.state}</strong> - <span className="font-mono">{addr.pincode}</span></p>
                        <p className="text-[11px] font-medium text-slate-400 mt-1">Phone: {addr.phone}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: PAYMENT METHOD (RAZORPAY ONLY) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-heading font-extrabold text-lg text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-bold">2</span>
              Payment Gateway
            </h2>

            <div className="p-4 bg-indigo-50/40 rounded-2xl border-2 border-indigo-600 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-lg">
                <FiCreditCard />
              </div>
              <div className="flex-1">
                <span className="font-heading font-extrabold text-slate-900 text-sm block">
                  Razorpay Online Payment
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  UPI, Debit/Credit Card, NetBanking (Click Place Order to launch Razorpay popup)
                </p>
              </div>
              <FiCheckCircle className="text-indigo-600 text-xl" />
            </div>
          </div>

          {/* Delivery Notes */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <label className="form-label" htmlFor="notes">Delivery Instructions / Notes (Optional)</label>
            <textarea
              id="notes"
              rows="2"
              placeholder="e.g. Leave package at gate, call before delivery..."
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              className="form-input text-xs"
            ></textarea>
          </div>
        </div>

        {/* Right Column: Order Summary & Place Order */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5 sticky top-24">
            <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3">
              Order Summary ({items.length} items)
            </h3>

            {/* Items mini list */}
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item._id} className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-bold text-slate-900">{item.quantity}x</span>
                    <span className="text-slate-700 truncate">
                      {item.product?.name} {item.variantName ? `(${item.variantName})` : ""}
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 font-mono">
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial Breakdown in INR (NO GST/TAXES) */}
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-bold text-slate-900">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>State Shipping Charge ({addresses.find(a => a._id === selectedAddressId)?.state || "Selected State"})</span>
                <span className="font-bold text-slate-900">
                  {shipping > 0 ? `₹${shipping.toLocaleString("en-IN")}` : "₹0 (Free)"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="font-heading font-extrabold text-slate-900 text-base">Total Payable</span>
              <span className="font-heading font-black text-2xl text-indigo-600">
                ₹{grandTotal.toLocaleString("en-IN")}
              </span>
            </div>

            {/* Place Order CTA */}
            <button
              onClick={handlePlaceOrder}
              disabled={processing || cartLoading || !isAuthenticated}
              className="w-full flex items-center justify-center gap-2 py-4 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-xl shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
            >
              {processing ? (
                <span className="flex items-center gap-2">
                  <span className="spinner w-4 h-4 border-2 border-white/30 border-t-white"></span>
                  Processing Razorpay...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Place Order & Pay ₹{grandTotal.toLocaleString("en-IN")} <FiArrowRight />
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
