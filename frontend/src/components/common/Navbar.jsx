/**
 * @file Navbar.jsx
 * @description Top header navigation with guest cart/wishlist icons (localStorage count), search, and role-based user dropdown.
 */

import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logoutUser } from "../../redux/slices/authSlice";
import { fetchCart } from "../../redux/slices/cartSlice";
import { fetchWishlist } from "../../redux/slices/wishlistSlice";
import { toast } from "react-hot-toast";
import {
  FiShoppingCart,
  FiHeart,
  FiUser,
  FiLogOut,
  FiGrid,
  FiSearch,
  FiChevronDown,
  FiPackage,
  FiShield,
  FiBriefcase,
  FiFolder,
  FiBox,
  FiMenu,
  FiX,
  FiUsers,
  FiBarChart2,
  FiMapPin,
  FiHome,
  FiShoppingBag,
  FiChevronRight
} from "react-icons/fi";

const Navbar = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { summary } = useSelector((state) => state.cart);
  const { wishlist } = useSelector((state) => state.wishlist);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [guestCartCount, setGuestCartCount] = useState(0);
  const [guestWishlistCount, setGuestWishlistCount] = useState(0);

  // Close mobile slider drawer whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  // Lock body scroll when mobile menu slider is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (isAuthenticated && user?.role === "customer") {
      dispatch(fetchCart());
      dispatch(fetchWishlist());
    }
  }, [dispatch, isAuthenticated, user]);

  // Track guest localStorage cart & wishlist counts
  useEffect(() => {
    const updateGuestCounts = () => {
      if (!isAuthenticated || !user) {
        const guestCart = JSON.parse(localStorage.getItem("guest_cart") || "[]");
        const guestWishlist = JSON.parse(localStorage.getItem("guest_wishlist") || "[]");
        setGuestCartCount(Array.isArray(guestCart) ? guestCart.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0);
        setGuestWishlistCount(Array.isArray(guestWishlist) ? guestWishlist.length : 0);
      } else {
        setGuestCartCount(0);
        setGuestWishlistCount(0);
      }
    };

    updateGuestCounts();

    // Listen for storage events to update counts in real-time
    window.addEventListener("storage", updateGuestCounts);
    window.addEventListener("guestCartUpdated", updateGuestCounts);
    return () => {
      window.removeEventListener("storage", updateGuestCounts);
      window.removeEventListener("guestCartUpdated", updateGuestCounts);
    };
  }, [isAuthenticated, user]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Logged out successfully");
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate("/login");
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setMobileMenuOpen(false);
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Determine cart count to show
  const isCustomer = isAuthenticated && user?.role === "customer";
  const showCartWishlist = !user || user?.role === "customer"; // show for guests & customers only
  const cartCount = isCustomer ? (summary?.totalItems || 0) : guestCartCount;
  const wishlistCount = isCustomer ? (wishlist?.products?.length || 0) : guestWishlistCount;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Banner / Announcement */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-700 to-purple-800 text-white text-[11px] sm:text-xs py-1.5 px-3 text-center font-medium tracking-wide truncate">
        🚀 Free Express Shipping on orders over ₹999 | Multi Vendor Marketplace
      </div>

      {/* Main Navbar Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 group flex-shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white text-lg sm:text-xl shadow-md group-hover:scale-105 transition-transform">
              🛒
            </div>
            <div>
              <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
                ShopMart
              </span>
              <span className="block text-[9px] sm:text-[10px] uppercase tracking-wider text-indigo-600 font-bold -mt-1">
                Marketplace
              </span>
            </div>
          </Link>

          {/* Search Bar (Only shown on medium & large screens) */}
          {showCartWishlist && (
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl relative">
              <input
                type="text"
                placeholder="Search 50,000+ products, brands & categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-24 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all"
              />
              <FiSearch className="absolute left-3.5 top-3 text-slate-400 text-base" />
              <button
                type="submit"
                className="absolute right-1 top-1 bottom-1 px-4 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                Search
              </button>
            </form>
          )}

          {/* Right Actions Header Row */}
          <div className="flex items-center gap-1 sm:gap-3">
            
            {/* Wishlist Icon — shown on desktop & mid screens (hidden on mobile since it's in the slider) */}
            {showCartWishlist && (
              <Link
                to="/customer/wishlist"
                className="hidden md:flex p-2 text-slate-600 hover:text-rose-500 hover:bg-slate-50 rounded-xl transition-colors relative items-center justify-center"
                title="Wishlist"
              >
                <FiHeart className="text-xl" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                    {wishlistCount > 9 ? "9+" : wishlistCount}
                  </span>
                )}
              </Link>
            )}

            {/* Cart Icon — shown on desktop & mid screens (hidden on mobile since it's in the slider) */}
            {showCartWishlist && (
              <Link
                to="/customer/cart"
                className="hidden md:flex p-2 text-slate-600 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-colors relative items-center justify-center"
                title="Shopping Cart"
              >
                <FiShoppingCart className="text-xl" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Dropdown / Auth Buttons — Desktop & Mid screens only */}
            {isAuthenticated && user ? (
              <div className="hidden md:block relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl hover:bg-slate-50 border border-slate-200 transition-all cursor-pointer shadow-2xs"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-extrabold text-xs flex-shrink-0 shadow-2xs border border-indigo-700">
                    {user?.avatar?.url ? (
                      <img src={user.avatar.url} alt="Profile" className="w-full h-full object-cover rounded-lg" />
                    ) : user?.firstName ? (
                      user.firstName.charAt(0).toUpperCase()
                    ) : (
                      <FiUser className="text-sm sm:text-base text-white" />
                    )}
                  </div>
                  <div className="hidden sm:block text-left pr-1">
                    <span className="block text-xs font-bold text-slate-800 leading-tight">
                      {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : "Account"}
                    </span>
                    <span className="block text-[10px] uppercase font-semibold text-indigo-600 tracking-wider">
                      {user?.role || "User"}
                    </span>
                  </div>
                  <FiChevronDown className="text-slate-400 text-xs hidden sm:block ml-0.5" />
                </button>

                {/* Dropdown Menu */}
                {dropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 fade-in"
                    onMouseLeave={() => setDropdownOpen(false)}
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs text-slate-400 font-medium">Signed in as</p>
                      <p className="text-sm font-bold text-slate-800 truncate">{user.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-600 border border-indigo-100">
                        {user.role}
                      </span>
                    </div>

                    <div className="py-1">
                      {/* Role Dashboard Link */}
                      {user.role === "admin" && (
                        <>
                          <Link
                            to="/admin/dashboard"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiShield className="text-indigo-600" /> Admin Dashboard
                          </Link>
                          <Link
                            to="/admin/users"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiUsers className="text-indigo-600" /> Manage Users
                          </Link>
                          <Link
                            to="/admin/categories"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiFolder className="text-indigo-600" /> Manage Categories
                          </Link>
                          <Link
                            to="/admin/products"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiBox className="text-indigo-600" /> Manage Products
                          </Link>
                          <Link
                            to="/admin/orders"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiPackage className="text-indigo-600" /> Manage Orders
                          </Link>
                          <Link
                            to="/admin/reports"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiBarChart2 className="text-indigo-600" /> Sales & Reports
                          </Link>
                          <Link
                            to="/admin/locations"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiMapPin className="text-indigo-600" /> Manage Locations
                          </Link>
                        </>
                      )}

                      {user.role === "salesperson" && (
                        <>
                          <Link
                            to="/seller/dashboard"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiBriefcase className="text-indigo-600" /> Vendor Dashboard
                          </Link>
                          <Link
                            to="/seller/products"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiBox className="text-indigo-600" /> My Products
                          </Link>
                          <Link
                            to="/seller/orders"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiPackage className="text-indigo-600" /> Store Orders
                          </Link>
                        </>
                      )}

                      {user.role === "customer" && (
                        <>
                          <Link
                            to="/customer/dashboard"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiGrid /> My Dashboard
                          </Link>
                          <Link
                            to="/customer/orders"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiPackage /> My Orders
                          </Link>
                        </>
                      )}

                      <Link
                        to={
                          user.role === "admin"
                            ? "/admin/profile"
                            : user.role === "salesperson"
                            ? "/seller/profile"
                            : "/customer/profile"
                        }
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <FiUser /> Profile Settings
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <FiLogOut /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition-all"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle Button (Hidden on md and desktop screens) */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <FiMenu className="text-2xl" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Slider Drawer & Backdrop */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity fade-in"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Sliding Menu Drawer */}
          <aside className="fixed inset-y-0 right-0 w-80 max-w-[85vw] bg-white z-50 shadow-2xl flex flex-col h-full transform transition-transform duration-300 ease-out">
            
            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white text-base shadow-xs">
                  🛒
                </div>
                <div>
                  <span className="font-heading font-extrabold text-lg text-slate-900 leading-none block">
                    ShopMart
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-indigo-600 font-bold block">
                    Marketplace
                  </span>
                </div>
              </Link>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-full transition-colors cursor-pointer"
                aria-label="Close menu"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="p-4 space-y-5 flex-1 overflow-y-auto">
              
              {/* Search Bar inside Mobile Slider */}
              {showCartWishlist && (
                <form onSubmit={handleSearch} className="relative">
                  <input
                    type="text"
                    placeholder="Search products, brands..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-20 py-2.5 bg-slate-100/90 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                  <FiSearch className="absolute left-3 top-3 text-slate-400 text-base" />
                  <button
                    type="submit"
                    className="absolute right-1 top-1 bottom-1 px-3 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
                  >
                    Search
                  </button>
                </form>
              )}

              {/* User Account Banner inside Slider */}
              {isAuthenticated && user ? (
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50/60 border border-indigo-100 flex items-center justify-between">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs overflow-hidden flex-shrink-0">
                      {user?.avatar?.url ? (
                        <img src={user.avatar.url} alt="Profile" className="w-full h-full object-cover" />
                      ) : user?.firstName ? (
                        user.firstName.charAt(0).toUpperCase()
                      ) : (
                        <FiUser className="text-lg" />
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : "Account"}
                      </p>
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 bg-indigo-100/80 px-2 py-0.5 rounded-md mt-0.5">
                        {user?.role}
                      </span>
                    </div>
                  </div>
                  <Link
                    to={
                      user.role === "admin"
                        ? "/admin/profile"
                        : user.role === "salesperson"
                        ? "/seller/profile"
                        : "/customer/profile"
                    }
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 text-indigo-600 hover:bg-white rounded-lg transition-colors flex-shrink-0"
                    title="Profile Settings"
                  >
                    <FiChevronRight className="text-xl" />
                  </Link>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/50 border border-slate-200 text-center space-y-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">Welcome to ShopMart</p>
                    <p className="text-xs text-slate-500 mt-0.5">Log in to view cart, orders & wishlist</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-3 text-center text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-xs hover:bg-slate-50 transition-colors"
                    >
                      Log In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-3 text-center text-xs font-bold text-white bg-indigo-600 rounded-xl shadow-xs hover:bg-indigo-700 transition-colors"
                    >
                      Register
                    </Link>
                  </div>
                </div>
              )}

              {/* Wishlist & Cart Action Cards inside Slider Drawer */}
              {showCartWishlist && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                    Quick Access
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Wishlist Card Button */}
                    <Link
                      to="/customer/wishlist"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-3.5 rounded-2xl bg-rose-50/70 hover:bg-rose-50 border border-rose-100 hover:border-rose-300 transition-all flex flex-col justify-between group relative"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                          <FiHeart className="text-lg" />
                        </div>
                        {wishlistCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold shadow-2xs">
                            {wishlistCount}
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 group-hover:text-rose-600 transition-colors block">
                          Wishlist
                        </span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {wishlistCount > 0 ? `${wishlistCount} saved` : "View saved"}
                        </span>
                      </div>
                    </Link>

                    {/* Cart Card Button */}
                    <Link
                      to="/customer/cart"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-3.5 rounded-2xl bg-indigo-50/70 hover:bg-indigo-50 border border-indigo-100 hover:border-indigo-300 transition-all flex flex-col justify-between group relative"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                          <FiShoppingCart className="text-lg" />
                        </div>
                        {cartCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-extrabold shadow-2xs">
                            {cartCount}
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors block">
                          My Cart
                        </span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {cartCount > 0 ? `${cartCount} items` : "View cart"}
                        </span>
                      </div>
                    </Link>
                  </div>
                </div>
              )}

              {/* Navigation Links inside Slider Drawer */}
              <div className="space-y-1 pt-1">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
                  Navigation Menu
                </h4>
                
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                >
                  <FiHome className="text-base text-slate-400" /> Home
                </Link>
                
                <Link
                  to="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                >
                  <FiShoppingBag className="text-base text-slate-400" /> All Products
                </Link>

                {/* Customer Menu Links */}
                {user?.role === "customer" && (
                  <>
                    <Link
                      to="/customer/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                    >
                      <FiGrid className="text-base text-slate-400" /> Customer Dashboard
                    </Link>
                    <Link
                      to="/customer/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                    >
                      <FiPackage className="text-base text-slate-400" /> My Orders
                    </Link>
                  </>
                )}

                {/* Vendor / Salesperson Links */}
                {user?.role === "salesperson" && (
                  <>
                    <Link
                      to="/seller/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiBriefcase className="text-base text-indigo-600" /> Vendor Dashboard
                    </Link>
                    <Link
                      to="/seller/products"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiBox className="text-base text-indigo-600" /> My Products
                    </Link>
                    <Link
                      to="/seller/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiPackage className="text-base text-indigo-600" /> Store Orders
                    </Link>
                  </>
                )}

                {/* Admin Links */}
                {user?.role === "admin" && (
                  <>
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiShield className="text-base text-indigo-600" /> Admin Dashboard
                    </Link>
                    <Link
                      to="/admin/users"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiUsers className="text-base text-indigo-600" /> Manage Users
                    </Link>
                    <Link
                      to="/admin/categories"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiFolder className="text-base text-indigo-600" /> Manage Categories
                    </Link>
                    <Link
                      to="/admin/products"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiBox className="text-base text-indigo-600" /> Manage Products
                    </Link>
                    <Link
                      to="/admin/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiPackage className="text-base text-indigo-600" /> Manage Orders
                    </Link>
                    <Link
                      to="/admin/reports"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiBarChart2 className="text-base text-indigo-600" /> Sales & Reports
                    </Link>
                    <Link
                      to="/admin/locations"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiMapPin className="text-base text-indigo-600" /> Manage Locations
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Footer / Logout Button inside Drawer */}
            {isAuthenticated && (
              <div className="p-4 border-t border-slate-100 bg-slate-50/70">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                >
                  <FiLogOut className="text-sm" /> Sign Out
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </header>
  );
};

export default Navbar;

