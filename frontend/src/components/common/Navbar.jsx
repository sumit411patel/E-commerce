/**
 * @file Navbar.jsx
 * @description Top header navigation with guest cart/wishlist icons (localStorage count), search, and role-based user dropdown.
 */

import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  FiMapPin
} from "react-icons/fi";

const Navbar = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { summary } = useSelector((state) => state.cart);
  const { wishlist } = useSelector((state) => state.wishlist);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [guestCartCount, setGuestCartCount] = useState(0);
  const [guestWishlistCount, setGuestWishlistCount] = useState(0);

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
    navigate("/login");
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Determine cart count to show
  const isCustomer = isAuthenticated && user?.role === "customer";
  const showCartWishlist = !user || user?.role === "customer"; // show for guests & customers only
  const cartCount = isCustomer ? (summary?.totalItems || 0) : guestCartCount;
  const wishlistCount = isCustomer ? (wishlist?.products?.length || 0) : guestWishlistCount;
  const cartLink = isCustomer ? "/customer/cart" : "/customer/cart"; // both go to cart page

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      {/* Top Banner / Announcement */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-700 to-purple-800 text-white text-xs py-1.5 px-4 text-center font-medium tracking-wide">
        🚀 Free Express Shipping on orders over ₹999 | Multi Vendor Marketplace
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 group flex-shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white text-xl shadow-md group-hover:scale-105 transition-transform">
              🛒
            </div>
            <div>
              <span className="font-heading font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
                ShopMart
              </span>
              <span className="block text-[10px] uppercase tracking-wider text-indigo-600 font-bold -mt-1">
                Marketplace
              </span>
            </div>
          </Link>

          {/* Search Bar (Only shown for Customers & Guests, hidden for Admin & Salesperson) */}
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
                className="absolute right-1 top-1 bottom-1 px-4 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors"
              >
                Search
              </button>
            </form>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-4">
            
            {/* Wishlist Icon — shown for guests and customers */}
            {showCartWishlist && (
              <Link
                to={isCustomer ? "/customer/wishlist" : "/customer/wishlist"}
                className="p-2 text-slate-600 hover:text-rose-500 hover:bg-slate-50 rounded-lg transition-colors relative"
                title="Wishlist"
              >
                <FiHeart className="text-xl" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                    {wishlistCount > 9 ? "9+" : wishlistCount}
                  </span>
                )}
              </Link>
            )}

            {/* Cart Icon — shown for guests and customers */}
            {showCartWishlist && (
              <Link
                to="/customer/cart"
                className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-slate-50 rounded-lg transition-colors relative"
                title="Shopping Cart"
              >
                <FiShoppingCart className="text-xl" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Dropdown / Auth Buttons */}
            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl hover:bg-slate-50 border border-slate-200 transition-all cursor-pointer shadow-sm"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-extrabold text-xs flex-shrink-0 shadow-sm border border-indigo-700">
                    {user?.avatar?.url ? (
                      <img src={user.avatar.url} alt="Profile" className="w-full h-full object-cover rounded-lg" />
                    ) : user?.firstName ? (
                      user.firstName.charAt(0).toUpperCase()
                    ) : (
                      <FiUser className="text-base text-white" />
                    )}
                  </div>
                  <div className="text-left pr-1">
                    <span className="block text-xs font-bold text-slate-800 leading-tight">
                      {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : "Account"}
                    </span>
                    <span className="block text-[10px] uppercase font-semibold text-indigo-600 tracking-wider">
                      {user?.role || "User"}
                    </span>
                  </div>
                  <FiChevronDown className="text-slate-400 text-xs ml-1" />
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
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <FiLogOut /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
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

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <FiX className="text-xl" /> : <FiMenu className="text-xl" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 pt-3 pb-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
            />
            <FiSearch className="absolute left-3 top-3 text-slate-400" />
          </form>
          <div className="flex flex-col space-y-2 pt-2 text-sm font-medium text-slate-700">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-1">
              Home
            </Link>
            <Link to="/products" onClick={() => setMobileMenuOpen(false)} className="py-1">
              All Products
            </Link>
            {showCartWishlist && (
              <Link to="/customer/cart" onClick={() => setMobileMenuOpen(false)} className="py-1 flex items-center gap-2">
                <FiShoppingCart /> Cart {cartCount > 0 && `(${cartCount})`}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
