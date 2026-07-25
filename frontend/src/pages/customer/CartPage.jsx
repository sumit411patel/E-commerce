/**
 * @file CartPage.jsx
 * @description Shopping Cart Page — shows guest localStorage cart OR authenticated DB cart.
 * Includes checkout popup with inline login, address selection, order summary & Razorpay payment.
 * No separate checkout page is needed.
 */

import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCart,
  updateCartItemQuantity,
  removeFromCart,
  clearCart,
} from "../../redux/slices/cartSlice";
import { setCredentials } from "../../redux/slices/authSlice";
import { syncGuestItems } from "../../utils/guestSync.util";
import api from "../../services/api";
import addressService from "../../services/addressService";
import SearchableCitySelect from "../../components/common/SearchableCitySelect";
import { toast } from "react-hot-toast";
import {
  FiShoppingCart,
  FiTrash2,
  FiPlus,
  FiMinus,
  FiArrowRight,
  FiShield,
  FiTruck,
  FiChevronRight,
  FiX,
  FiUser,
  FiMail,
  FiKey,
  FiPhone,
  FiCheckCircle,
  FiMapPin,
  FiCreditCard,
  FiAlertCircle,
  FiLock
} from "react-icons/fi";

/* ─────────────────────────────────────────────
   Helper: Load and save guest cart from localStorage
───────────────────────────────────────────── */
const getGuestCart = () => JSON.parse(localStorage.getItem("guest_cart") || "[]");
const saveGuestCart = (cart) => {
  localStorage.setItem("guest_cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("guestCartUpdated"));
};

const CartPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { cart, summary, loading: cartLoading } = useSelector((state) => state.cart);

  const isCustomer = isAuthenticated && user?.role === "customer";

  // Guest cart state
  const [guestCart, setGuestCart] = useState([]);

  // Checkout popup state
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState("auth"); // auth | address | confirm | processing

  // Inline auth state
  const [authTab, setAuthTab] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authFirstName, setAuthFirstName] = useState("");
  const [authLastName, setAuthLastName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Address state
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  // State-wise Shipping Charge State
  const [statesData, setStatesData] = useState([]);
  const [stateShippingCharge, setStateShippingCharge] = useState(0);

  // Address form modal
  const [locations, setLocations] = useState({});
  const [statesList, setStatesList] = useState([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newAddressLine1, setNewAddressLine1] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newState, setNewState] = useState("");
  const [newPincode, setNewPincode] = useState("");

  // Payment processing state
  const [customerNotes, setCustomerNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  // ── Load guest cart from localStorage ──
  const loadGuestCart = useCallback(() => {
    if (!isCustomer) {
      setGuestCart(getGuestCart());
    }
  }, [isCustomer]);

  useEffect(() => {
    loadGuestCart();
    if (isCustomer) {
      dispatch(fetchCart());
    }

    // 30-second auto-refresh polling interval from backend
    const interval = setInterval(() => {
      if (isCustomer) {
        dispatch(fetchCart());
      } else {
        loadGuestCart();
      }
    }, 30000);

    window.addEventListener("guestCartUpdated", loadGuestCart);
    return () => {
      clearInterval(interval);
      window.removeEventListener("guestCartUpdated", loadGuestCart);
    };
  }, [dispatch, isCustomer, loadGuestCart]);

  const fetchStateShipping = (stateName, statesListArray = statesData) => {
    if (!stateName) {
      setStateShippingCharge(0);
      return;
    }
    const matchedState = statesListArray.find(
      (s) => s.name?.trim().toLowerCase() === stateName.trim().toLowerCase()
    );
    if (matchedState && matchedState.shippingCharge !== undefined) {
      setStateShippingCharge(matchedState.shippingCharge);
    } else {
      api.get(`/cart?state=${encodeURIComponent(stateName)}`)
        .then((res) => setStateShippingCharge(res.data?.data?.summary?.shipping || 0))
        .catch(() => setStateShippingCharge(0));
    }
  };

  // ── Load addresses when authenticated ──
  const loadAddresses = useCallback(async () => {
    try {
      const [addrRes, locRes] = await Promise.all([
        addressService.getAddresses(),
        api.get("/locations"),
      ]);
      const addrs = addrRes.data.addresses || [];
      setAddresses(addrs);
      const stDocs = locRes.data.data.states || [];
      setStatesData(stDocs);
      
      const defaultAddr = addrs.find((a) => a.isDefault) || addrs[0];
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr._id);
        fetchStateShipping(defaultAddr.state, stDocs);
      }
      const grouped = locRes.data.data.grouped || {};
      setLocations(grouped);
      const stList = Object.keys(grouped);
      setStatesList(stList);
      if (stList.length > 0 && !newState) {
        setNewState(stList[0]);
        setNewCity((grouped[stList[0]] || [])[0] || "");
      }
    } catch {
      // ignore
    }
  }, [newState]);

  useEffect(() => {
    if (isCustomer && showCheckout) {
      loadAddresses();
    }
  }, [isCustomer, showCheckout, loadAddresses]);


  // ── Guest cart actions ──
  const handleGuestUpdateQty = (productId, variantName, delta, currentQty) => {
    const newQty = currentQty + delta;
    if (newQty < 1) return;
    const updated = getGuestCart().map((item) => {
      if (item.productId === productId && item.variantName === variantName) {
        return { ...item, quantity: newQty };
      }
      return item;
    });
    saveGuestCart(updated);
    setGuestCart(updated);
  };

  const handleGuestRemoveItem = (productId, variantName) => {
    const updated = getGuestCart().filter(
      (item) => !(item.productId === productId && item.variantName === variantName)
    );
    saveGuestCart(updated);
    setGuestCart(updated);
    toast.success("Removed from cart.");
  };

  const handleGuestClearCart = () => {
    saveGuestCart([]);
    setGuestCart([]);
    toast.success("Cart cleared.");
  };

  // ── DB cart actions ──
  const handleUpdateQty = async (productId, currentQty, delta, variantName = null) => {
    const newQty = currentQty + delta;
    if (newQty < 1) return;
    const res = await dispatch(updateCartItemQuantity({ productId, quantity: newQty, variantName }));
    if (updateCartItemQuantity.rejected.match(res)) {
      toast.error(res.payload || "Could not update quantity.");
    }
  };

  const handleRemoveItem = async (productId, productName, variantName = null) => {
    const res = await dispatch(removeFromCart({ productId, variantName }));
    if (removeFromCart.fulfilled.match(res)) {
      toast.success(`Removed "${productName}" from cart.`);
    }
  };

  const handleClearCart = async () => {
    const res = await dispatch(clearCart());
    if (clearCart.fulfilled.match(res)) {
      toast.success("Cart cleared.");
    }
  };

  // ── Open checkout ──
  const handleOpenCheckout = () => {
    if (hasOutOfStockItems) {
      toast.error("Please remove sold out or out-of-stock products from your cart to checkout.");
      return;
    }
    if (isCustomer) {
      if (dbItems.length === 0) {
        toast.error("Your cart is empty.");
        return;
      }
      setCheckoutStep("address");
    } else {
      if (guestCart.length === 0) {
        toast.error("Your cart is empty.");
        return;
      }
      setCheckoutStep("auth");
    }
    setShowCheckout(true);
  };

  // ── Inline Login Handler ──
  const handleInlineLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await api.post("/auth/login", { email: authEmail.trim(), password: authPassword });
      const { token, user: loggedUser } = res.data;
      if (loggedUser.role !== "customer") {
        // Admin or salesperson — destroy guest localStorage items
        localStorage.removeItem("guest_cart");
        localStorage.removeItem("guest_wishlist");
        toast.error("Only customer accounts can checkout. Admin/Seller localStorage cart cleared.");
        setShowCheckout(false);
        return;
      }
      dispatch(setCredentials({ token, user: loggedUser }));
      toast.success(`Welcome back, ${loggedUser.firstName}!`);
      await syncGuestItems(loggedUser.role);
      await dispatch(fetchCart());
      await loadAddresses();
      setCheckoutStep("address");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // ── Inline Register Handler ──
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
      await dispatch(fetchCart());
      await loadAddresses();
      setCheckoutStep("address");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // ── Add inline address ──
  const handleAddInlineAddress = async (e) => {
    e.preventDefault();
    if (addresses.length >= 3) {
      toast.error("You can add a maximum of 3 delivery addresses.");
      return;
    }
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
      toast.success("Address saved!");
      setShowAddressForm(false);
      await loadAddresses();
      const newAddr = res.data.address;
      setSelectedAddressId(newAddr._id);
      fetchStateShipping(newAddr.state);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add address.");
    }
  };

  const handleSelectAddress = (addr) => {
    setSelectedAddressId(addr._id);
    fetchStateShipping(addr.state);
  };

  const loadRazorpaySDK = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Test Mode Payment Gateway Modal state
  const [testModalData, setTestModalData] = useState(null);

  // ── Place Order & Razorpay flow ──
  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error("Please select a delivery address.");
      return;
    }
    setProcessing(true);
    try {
      const res = await api.post("/payments/create-unpaid-order", {
        addressId: selectedAddressId,
        customerNotes,
      });
      const { orderId, razorpayOrderId, keyId, amount, currency, isMockMode, grandTotal: orderGrandTotal } = res.data.data;

      // If test mode or mock order ID: show interactive test payment gateway modal
      if (isMockMode || (razorpayOrderId && razorpayOrderId.startsWith("order_mock_"))) {
        setTestModalData({
          orderId,
          razorpayOrderId,
          amount: orderGrandTotal || (amount ? amount / 100 : grandTotal),
        });
        return;
      }

      const isLoaded = await loadRazorpaySDK();
      if (!isLoaded || !window.Razorpay) {
        // Fallback to interactive test payment modal if script blocked by browser
        setTestModalData({
          orderId,
          razorpayOrderId,
          amount: orderGrandTotal || (amount ? amount / 100 : grandTotal),
        });
        return;
      }

      const options = {
        key: keyId,
        amount,
        currency: currency || "INR",
        name: "ShopMart Marketplace",
        description: "Order Payment",
        order_id: razorpayOrderId,
        prefill: {
          name: selectedAddress?.fullName || user?.firstName || "",
          email: user?.email || "",
          contact: selectedAddress?.phone || user?.phone || "",
        },
        theme: {
          color: "#4f46e5",
        },
        handler: async function (response) {
          await finalizePayment({
            orderId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            toast.error("Payment cancelled. Your order remains unpaid in system.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response) {
        setProcessing(false);
        toast.error(response.error.description || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || "Order creation failed.");
      setProcessing(false);
    }
  };

  const finalizePayment = async (params) => {
    try {
      const res = await api.post("/payments/verify-payment", params);
      toast.success("Payment successful! Order confirmed. 🎉");
      dispatch(clearCart());
      setShowCheckout(false);
      setTestModalData(null);
      navigate(`/order-success/${res.data.data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment verification failed.");
    } finally {
      setProcessing(false);
    }
  };

  // ── Cart data ──
  const dbItems = cart?.items || [];
  const subtotal = summary?.subtotal || 0;
  const shipping = stateShippingCharge;
  const grandTotal = subtotal + shipping;

  // Guest subtotal computed from product prices
  const guestSubtotal = guestCart.reduce((sum, item) => {
    const price = item.product?.discountPrice > 0 ? item.product.discountPrice : (item.product?.price || 0);
    return sum + price * item.quantity;
  }, 0);

  const FREE_SHIPPING_THRESHOLD = 999;
  const displaySubtotal = isCustomer ? subtotal : guestSubtotal;
  const amountNeededForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - displaySubtotal);

  const displayItems = isCustomer ? dbItems : guestCart;
  const isEmpty = displayItems.length === 0;

  const getCartItemStock = (item) => {
    const prod = item.product;
    if (!prod) return { availableStock: 0, isOutOfStock: true };
    let availableStock = prod.stock || 0;
    if (item.variantName && prod.variants && prod.variants.length > 0) {
      const matchVar = prod.variants.find((v) => v.name === item.variantName);
      availableStock = matchVar ? matchVar.stock : 0;
    }
    const isOutOfStock = availableStock <= 0 || availableStock < item.quantity;
    return { availableStock, isOutOfStock };
  };

  const hasOutOfStockItems = displayItems.some((item) => getCartItemStock(item).isOutOfStock);

  // ── Selected address label ──
  const selectedAddress = addresses.find((a) => a._id === selectedAddressId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-6">
      
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
        <Link to="/" className="hover:text-indigo-600">Home</Link>
        <FiChevronRight />
        <span className="text-slate-900 font-bold">Shopping Cart</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900 flex items-center gap-2">
            <FiShoppingCart className="text-indigo-600" /> Shopping Cart
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {!isAuthenticated && (
              <span className="text-amber-600 font-semibold">Guest cart — </span>
            )}
            Review your items before checkout
          </p>
        </div>

        {!isEmpty && (
          <button
            onClick={isCustomer ? handleClearCart : handleGuestClearCart}
            className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-rose-100"
          >
            <FiTrash2 /> Clear Cart
          </button>
        )}
      </div>

      {/* Sold Out Alert Banner */}
      {!isEmpty && hasOutOfStockItems && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3 text-rose-800 text-xs font-bold fade-in shadow-sm">
          <FiAlertCircle className="text-2xl text-rose-600 flex-shrink-0" />
          <div className="flex-1">
            <span className="font-extrabold uppercase block tracking-wider text-[10px] text-rose-600">Action Required to Checkout</span>
            Some products in your cart are <strong>Sold Out / Out of Stock</strong>. Please remove sold out products from your cart to proceed to checkout.
          </div>
        </div>
      )}

      {/* Free Shipping Progress */}
      {!isEmpty && amountNeededForFreeShipping > 0 && (
        <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white p-4 rounded-2xl shadow-sm text-xs font-semibold flex items-center gap-3">
          <FiTruck className="text-xl flex-shrink-0" />
          <span>
            Add <span className="font-extrabold">₹{amountNeededForFreeShipping.toLocaleString("en-IN")}</span> more to qualify for FREE Express Shipping!
          </span>
        </div>
      )}

      {cartLoading && isCustomer ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
          <div className="spinner mx-auto mb-3"></div>
          <p className="text-slate-500 font-medium text-sm">Loading cart...</p>
        </div>
      ) : isEmpty ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100 space-y-4">
          <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-3xl mx-auto">🛒</div>
          <h2 className="font-heading font-extrabold text-xl text-slate-800">Your Cart is Empty</h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Explore our products and start shopping!
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-2xl shadow-lg shadow-indigo-200 transition-all"
          >
            Start Shopping Now <FiArrowRight />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Items List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-100 overflow-hidden">
              {isCustomer
                ? dbItems.map((item) => {
                    const prod = item.product;
                    if (!prod) return null;
                    const { availableStock, isOutOfStock } = getCartItemStock(item);
                    const lineTotal = item.price * item.quantity;
                    return (
                      <div
                        key={item._id || prod._id}
                        className={`p-5 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors ${isOutOfStock ? "bg-rose-50/40" : "hover:bg-slate-50/50"}`}
                      >
                        <div className="flex items-center gap-4 w-full sm:w-auto">
                          <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {prod.images?.[0]?.url ? (
                              <img src={prod.images[0].url} alt={prod.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xl">🛒</span>
                            )}
                          </div>
                          <div>
                            <Link to={`/product/${prod._id}`}>
                              <h3 className="font-heading font-bold text-slate-900 text-sm hover:text-indigo-600 line-clamp-1">{prod.name}</h3>
                            </Link>
                            {item.variantName && (
                              <p className="text-[11px] text-indigo-600 font-bold">Variant: {item.variantName}</p>
                            )}
                            {item.seller?.storeName && (
                              <p className="text-[11px] text-slate-400 font-medium">Seller: {item.seller.storeName}</p>
                            )}
                            <p className="text-xs font-bold text-slate-900 mt-1">₹{item.price.toLocaleString("en-IN")} each</p>
                            {isOutOfStock && (
                              <p className="text-xs font-bold text-rose-600 flex items-center gap-1 mt-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg w-fit">
                                <FiAlertCircle /> {availableStock === 0 ? "Product Sold Out" : `Insufficient Stock (Only ${availableStock} left)`}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                          <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200">
                            <button
                              onClick={() => handleUpdateQty(prod._id, item.quantity, -1, item.variantName)}
                              disabled={item.quantity <= 1}
                              className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-white rounded-lg transition-colors disabled:opacity-30"
                            >
                              <FiMinus className="text-xs" />
                            </button>
                            <span className="w-8 text-center font-bold text-slate-900 text-xs">{item.quantity}</span>
                            <button
                              onClick={() => handleUpdateQty(prod._id, item.quantity, 1, item.variantName)}
                              disabled={item.quantity >= availableStock}
                              className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-white rounded-lg transition-colors disabled:opacity-30"
                            >
                              <FiPlus className="text-xs" />
                            </button>
                          </div>
                          <div className="text-right min-w-[80px]">
                            <span className="font-heading font-extrabold text-base text-slate-900">₹{lineTotal.toLocaleString("en-IN")}</span>
                          </div>
                          <button
                            onClick={() => handleRemoveItem(prod._id, prod.name, item.variantName)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                          >
                            <FiTrash2 className="text-base" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                : guestCart.map((item, idx) => {
                    const { availableStock, isOutOfStock } = getCartItemStock(item);
                    const price = item.product?.discountPrice > 0 ? item.product.discountPrice : (item.product?.price || 0);
                    const lineTotal = price * item.quantity;
                    return (
                      <div key={idx} className={`p-5 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors ${isOutOfStock ? "bg-rose-50/40" : "hover:bg-slate-50/50"}`}>
                        <div className="flex items-center gap-4 w-full sm:w-auto">
                          <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {item.product?.thumbnail ? (
                              <img src={item.product.thumbnail} alt={item.product?.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xl">🛒</span>
                            )}
                          </div>
                          <div>
                            <h3 className="font-heading font-bold text-slate-900 text-sm line-clamp-1">{item.product?.name || "Product"}</h3>
                            {item.variantName && (
                              <p className="text-[11px] text-indigo-600 font-bold">Variant: {item.variantName}</p>
                            )}
                            <p className="text-xs font-bold text-slate-900 mt-1">₹{price.toLocaleString("en-IN")} each</p>
                            {isOutOfStock && (
                              <p className="text-xs font-bold text-rose-600 flex items-center gap-1 mt-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg w-fit">
                                <FiAlertCircle /> {availableStock === 0 ? "Product Sold Out" : `Insufficient Stock (Only ${availableStock} left)`}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                          <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200">
                            <button
                              onClick={() => handleGuestUpdateQty(item.productId, item.variantName, -1, item.quantity)}
                              disabled={item.quantity <= 1}
                              className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-white rounded-lg transition-colors disabled:opacity-30"
                            >
                              <FiMinus className="text-xs" />
                            </button>
                            <span className="w-8 text-center font-bold text-slate-900 text-xs">{item.quantity}</span>
                            <button
                              onClick={() => handleGuestUpdateQty(item.productId, item.variantName, 1, item.quantity)}
                              disabled={item.quantity >= availableStock}
                              className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-white rounded-lg transition-colors disabled:opacity-30"
                            >
                              <FiPlus className="text-xs" />
                            </button>
                          </div>
                          <div className="text-right min-w-[80px]">
                            <span className="font-heading font-extrabold text-base text-slate-900">₹{lineTotal.toLocaleString("en-IN")}</span>
                          </div>
                          <button
                            onClick={() => handleGuestRemoveItem(item.productId, item.variantName)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                          >
                            <FiTrash2 className="text-base" />
                          </button>
                        </div>
                      </div>
                    );
                  })
              }
            </div>
          </div>

          {/* Order Summary */}
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
              <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3">Order Summary</h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>Subtotal ({isCustomer ? (summary?.totalItems || 0) : guestCart.reduce((s, i) => s + i.quantity, 0)} items)</span>
                  <span className="font-bold text-slate-900">₹{displaySubtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>Shipping</span>
                  <span className="font-bold text-slate-400 italic text-[11px]">Calculated at checkout</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
                <span className="font-heading font-extrabold text-base text-slate-900">Subtotal</span>
                <span className="font-heading font-black text-2xl text-indigo-600">
                  ₹{displaySubtotal.toLocaleString("en-IN")}
                </span>
              </div>

              {hasOutOfStockItems && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-[11px] font-bold flex items-center gap-2">
                  <FiAlertCircle className="text-lg text-rose-600 flex-shrink-0" />
                  <span>Please remove sold out items from your cart to checkout.</span>
                </div>
              )}

              <button
                onClick={handleOpenCheckout}
                disabled={hasOutOfStockItems}
                className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 font-semibold text-sm rounded-2xl shadow-lg transition-all ${
                  hasOutOfStockItems
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none border border-slate-300"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 cursor-pointer"
                }`}
                title={hasOutOfStockItems ? "Please remove sold out items from cart to checkout" : "Proceed to Checkout"}
              >
                {hasOutOfStockItems ? "Remove Sold Out Items to Checkout" : "Proceed to Checkout"} <FiArrowRight />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2 text-center text-xs text-slate-500">
              <div className="flex items-center justify-center gap-2 text-slate-700 font-bold">
                <FiShield className="text-emerald-600 text-base" /> Safe & Secure Checkout
              </div>
              <p className="text-[11px]">Razorpay Payments | 256-bit Encryption</p>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          CHECKOUT POPUP MODAL
      ═══════════════════════════════════════════ */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto fade-in">
            
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between rounded-t-3xl z-10">
              <div>
                <h2 className="font-heading font-extrabold text-xl text-slate-900 flex items-center gap-2">
                  <FiLock className="text-indigo-600" />
                  {checkoutStep === "auth" && "Login to Continue"}
                  {checkoutStep === "address" && "Select Delivery Address"}
                  {checkoutStep === "confirm" && "Confirm & Pay"}
                </h2>
                {/* Step indicators */}
                <div className="flex items-center gap-2 mt-1.5">
                  {["auth", "address", "confirm"].map((step, i) => {
                    const stepIdx = ["auth", "address", "confirm"].indexOf(checkoutStep);
                    const thisIdx = i;
                    return (
                      <div
                        key={step}
                        className={`w-2 h-2 rounded-full transition-all ${
                          thisIdx <= stepIdx ? "bg-indigo-600" : "bg-slate-200"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
              <button
                onClick={() => setShowCheckout(false)}
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              
              {/* ── STEP: AUTH ── */}
              {checkoutStep === "auth" && (
                <div className="space-y-5">
                  <p className="text-xs text-slate-500 text-center">
                    Please log in or create an account to complete your purchase.
                  </p>

                  {/* Tabs */}
                  <div className="flex p-1 bg-slate-100 rounded-2xl">
                    <button
                      onClick={() => setAuthTab("login")}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${authTab === "login" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600"}`}
                    >
                      Log In
                    </button>
                    <button
                      onClick={() => setAuthTab("register")}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${authTab === "register" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600"}`}
                    >
                      Register
                    </button>
                  </div>

                  {authTab === "login" ? (
                    <form onSubmit={handleInlineLogin} className="space-y-4 text-xs">
                      <div>
                        <label className="form-label">Email Address *</label>
                        <div className="relative">
                          <input type="email" placeholder="name@example.com" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} className="form-input text-xs pl-10" required />
                          <FiMail className="absolute left-3.5 top-3 text-slate-400" />
                        </div>
                      </div>
                      <div>
                        <label className="form-label">Password *</label>
                        <div className="relative">
                          <input type="password" placeholder="••••••••" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} className="form-input text-xs pl-10" required />
                          <FiKey className="absolute left-3.5 top-3 text-slate-400" />
                        </div>
                      </div>
                      <button type="submit" disabled={authLoading} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50">
                        {authLoading ? "Logging in..." : "Log In & Continue"}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleInlineRegister} className="space-y-4 text-xs">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="form-label">First Name *</label>
                          <input type="text" placeholder="John" value={authFirstName} onChange={(e) => setAuthFirstName(e.target.value)} className="form-input text-xs" required />
                        </div>
                        <div>
                          <label className="form-label">Last Name *</label>
                          <input type="text" placeholder="Doe" value={authLastName} onChange={(e) => setAuthLastName(e.target.value)} className="form-input text-xs" required />
                        </div>
                      </div>
                      <div>
                        <label className="form-label">Email *</label>
                        <input type="email" placeholder="name@example.com" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} className="form-input text-xs" required />
                      </div>
                      <div>
                        <label className="form-label">Phone *</label>
                        <input type="text" placeholder="9876543210" maxLength="10" value={authPhone} onChange={(e) => setAuthPhone(e.target.value.replace(/\D/g, ""))} className="form-input text-xs" required />
                      </div>
                      <div>
                        <label className="form-label">Password (min 8 chars) *</label>
                        <input type="password" placeholder="••••••••" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} className="form-input text-xs" required minLength="8" />
                      </div>
                      <button type="submit" disabled={authLoading} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50">
                        {authLoading ? "Creating Account..." : "Register & Continue"}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* ── STEP: ADDRESS ── */}
              {checkoutStep === "address" && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <FiMapPin className="text-indigo-600" /> Delivery Address
                    </h3>
                    <button
                      onClick={() => {
                        if (!showAddressForm && addresses.length >= 3) {
                          toast.error("You can add a maximum of 3 delivery addresses.");
                          return;
                        }
                        setShowAddressForm(!showAddressForm);
                      }}
                      className="text-xs font-bold text-indigo-600 flex items-center gap-1 cursor-pointer hover:underline"
                    >
                      <FiPlus /> Add New
                    </button>
                  </div>

                  {showAddressForm && (
                    <form onSubmit={handleAddInlineAddress} className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-3 text-xs">
                      <p className="font-bold text-indigo-900 uppercase text-[11px]">Quick Add Delivery Address</p>
                      <div className="grid grid-cols-2 gap-3">
                        <input type="text" placeholder="Full Name *" value={newFullName} onChange={(e) => setNewFullName(e.target.value)} className="form-input text-xs" required />
                        <input type="text" placeholder="Phone (10 digits) *" maxLength="10" value={newPhone} onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ""))} className="form-input text-xs" required />
                      </div>
                      <input type="text" placeholder="Address Line 1 (min 30 chars) *" minLength="30" value={newAddressLine1} onChange={(e) => setNewAddressLine1(e.target.value)} className="form-input text-xs" required />
                      <div className="grid grid-cols-3 gap-3">
                        <select value={newState} onChange={(e) => { setNewState(e.target.value); setNewCity((locations[e.target.value] || [])[0] || ""); }} className="form-input text-xs" required>
                          {statesList.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                        <div className="col-span-2">
                          <SearchableCitySelect cities={locations[newState] || []} value={newCity} onChange={setNewCity} disabled={!newState} />
                        </div>
                      </div>
                      <input type="text" placeholder="Pincode (6 digits) *" maxLength="6" value={newPincode} onChange={(e) => setNewPincode(e.target.value.replace(/\D/g, ""))} className="form-input text-xs" required />
                      <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs cursor-pointer">Save & Select</button>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="text-center py-6">
                      <p className="text-xs text-slate-400 mb-3">No addresses on your account. Add one above.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {addresses.map((addr) => {
                        const matchSt = statesData.find(
                          (s) => s.name?.trim().toLowerCase() === addr.state?.trim().toLowerCase()
                        );
                        const stateCharge = matchSt && matchSt.shippingCharge !== undefined ? matchSt.shippingCharge : null;

                        return (
                          <label
                            key={addr._id}
                            onClick={() => handleSelectAddress(addr)}
                            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer block ${
                              selectedAddressId === addr._id
                                ? "border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-100"
                                : "border-slate-100 hover:border-slate-200"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <input type="radio" name="addr" checked={selectedAddressId === addr._id} onChange={() => handleSelectAddress(addr)} className="text-indigo-600" />
                                <span className="font-bold text-slate-900 text-sm">{addr.fullName}</span>
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{addr.label}</span>
                              </div>
                              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100">
                                Shipping: {stateCharge !== null ? `₹${stateCharge}` : "Calculated"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 pl-5">{addr.addressLine1}</p>
                            <p className="text-xs text-slate-600 pl-5">{addr.city}, <strong className="text-indigo-700">{addr.state}</strong> - <span className="font-mono">{addr.pincode}</span></p>
                            <p className="text-[11px] text-slate-400 pl-5">Phone: {addr.phone}</p>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <button
                    onClick={() => { if (!selectedAddressId) { toast.error("Please select or add a delivery address."); return; } setCheckoutStep("confirm"); }}
                    disabled={!selectedAddressId}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    Continue to Order Review <FiArrowRight />
                  </button>
                </div>
              )}

              {/* ── STEP: CONFIRM & PAY ── */}
              {checkoutStep === "confirm" && (
                <div className="space-y-5">
                  {/* Delivery Address Summary */}
                  {selectedAddress && (
                    <div className="p-4 bg-indigo-50/40 rounded-2xl border border-indigo-100 text-xs">
                      <p className="font-bold text-indigo-800 mb-1 flex items-center gap-1"><FiMapPin /> Delivering to:</p>
                      <p className="font-bold text-slate-900">{selectedAddress.fullName}</p>
                      <p className="text-slate-600">{selectedAddress.addressLine1}</p>
                      <p className="text-slate-600">{selectedAddress.city}, {selectedAddress.state} - {selectedAddress.pincode}</p>
                      <button onClick={() => setCheckoutStep("address")} className="text-indigo-600 font-bold mt-1 hover:underline cursor-pointer text-[11px]">Change Address</button>
                    </div>
                  )}

                  {/* Items Summary */}
                  <div>
                    <h3 className="font-heading font-extrabold text-base text-slate-900 mb-3">Order Items</h3>
                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {dbItems.map((item) => (
                        <div key={item._id} className="flex items-center justify-between text-xs bg-slate-50 p-3 rounded-xl">
                          <div className="truncate flex-1 mr-2">
                            <span className="font-bold text-slate-800">{item.quantity}×</span> {item.product?.name}
                            {item.variantName && <span className="text-indigo-600 font-semibold ml-1">({item.variantName})</span>}
                          </div>
                          <span className="font-bold text-slate-900 font-mono flex-shrink-0">₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Financial Breakdown — INR, no GST */}
                  <div className="bg-slate-50 p-4 rounded-2xl space-y-2 text-xs border border-slate-100">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-bold text-slate-900">₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Shipping ({selectedAddress?.state})</span>
                      <span className="font-bold text-slate-900">
                        {shipping > 0 ? `₹${shipping.toLocaleString("en-IN")}` : "₹0 (Free)"}
                      </span>
                    </div>
                    <div className="flex justify-between font-extrabold text-sm text-slate-900 pt-2 border-t border-slate-200">
                      <span>Total Payable</span>
                      <span className="text-indigo-600">₹{grandTotal.toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  {/* Payment method info */}
                  <div className="p-4 bg-white rounded-2xl border-2 border-indigo-200 flex items-center gap-3 text-xs">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                      <FiCreditCard />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Razorpay Online Payment</p>
                      <p className="text-slate-400 text-[11px]">UPI, Debit/Credit Card, NetBanking — secured 256-bit encryption</p>
                    </div>
                    <FiCheckCircle className="text-indigo-600 text-lg ml-auto flex-shrink-0" />
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="form-label text-xs">Delivery Notes (Optional)</label>
                    <textarea rows="2" placeholder="e.g. Leave at gate, call before delivery..." value={customerNotes} onChange={(e) => setCustomerNotes(e.target.value)} className="form-input text-xs"></textarea>
                  </div>

                  <button
                    onClick={handlePlaceOrder}
                    disabled={processing}
                    className="w-full flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-xl shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {processing ? (
                      <span className="flex items-center gap-2"><span className="spinner w-4 h-4 border-2 border-white/30 border-t-white"></span> Processing...</span>
                    ) : (
                      <span className="flex items-center gap-2">Pay ₹{grandTotal.toLocaleString("en-IN")} via Razorpay <FiArrowRight /></span>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          RAZORPAY TEST PAYMENT GATEWAY MODAL
      ═══════════════════════════════════════════ */}
      {testModalData && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 fade-in">
          <div className="bg-slate-900 text-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-800 space-y-0">
            
            {/* Modal Header (Navy Blue & Razorpay Styling) */}
            <div className="bg-gradient-to-r from-indigo-900 to-slate-900 p-6 flex items-center justify-between border-b border-slate-800 relative">
              <span className="absolute top-3 right-3 bg-amber-500 text-slate-950 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full tracking-wider shadow-sm">
                Test Mode Gateway
              </span>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-xl text-white font-black shadow-lg">
                  <FiLock />
                </div>
                <div>
                  <h3 className="font-heading font-extrabold text-lg text-white">Razorpay Secure</h3>
                  <p className="text-[11px] text-indigo-200">ShopMart Marketplace Payment</p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 bg-slate-900">
              <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/50 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Total Amount</span>
                  <span className="font-heading font-black text-2xl text-emerald-400">₹{testModalData.amount?.toLocaleString("en-IN")}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono text-slate-400 block">Order ID</span>
                  <span className="text-xs font-mono font-bold text-indigo-300">{testModalData.razorpayOrderId}</span>
                </div>
              </div>

              {/* Payment Methods Simulation */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Simulated Payment Method:</span>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2.5 bg-indigo-950/60 border border-indigo-600 rounded-xl text-indigo-300 font-bold">
                    💳 Card / UPI
                  </div>
                  <div className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 font-medium">
                    🏦 NetBanking
                  </div>
                  <div className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 font-medium">
                    📱 Wallet
                  </div>
                </div>
              </div>

              <div className="p-3 bg-indigo-950/40 rounded-xl border border-indigo-900/50 text-[11px] text-indigo-300 flex items-center gap-2">
                <FiCheckCircle className="text-emerald-400 text-lg flex-shrink-0" />
                <span>Simulate completing payment via Razorpay sandbox.</span>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() =>
                    finalizePayment({
                      orderId: testModalData.orderId,
                      razorpayOrderId: testModalData.razorpayOrderId,
                      razorpayPaymentId: `pay_test_${Date.now()}`,
                      razorpaySignature: `sig_test_${Date.now()}`,
                    })
                  }
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-sm rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <FiCheckCircle className="text-base" /> Complete Payment (₹{testModalData.amount?.toLocaleString("en-IN")})
                </button>

                <button
                  onClick={() => {
                    setTestModalData(null);
                    setProcessing(false);
                    toast.error("Payment cancelled. Order saved as unpaid.");
                  }}
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-2xl transition-all cursor-pointer"
                >
                  Cancel & Pay Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
