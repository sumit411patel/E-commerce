/**
 * @file RegisterPage.jsx
 * @description Registration page supporting Customer & Salesperson (Vendor) roles with form validation.
 */

import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { registerUser, clearError } from "../../redux/slices/authSlice";
import { toast } from "react-hot-toast";
import { FiUser, FiMail, FiLock, FiPhone, FiBriefcase, FiEye, FiEyeOff, FiArrowRight } from "react-icons/fi";

const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = searchParams.get("role") === "salesperson" ? "salesperson" : "customer";
  const [role, setRole] = useState(initialRole);
  const [showPassword, setShowPassword] = useState(false);

  const { isAuthenticated, user, loading, error } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      role: initialRole,
    },
  });

  useEffect(() => {
    setValue("role", role);
  }, [role, setValue]);

  // Redirect if authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === "admin") navigate("/admin/dashboard");
      else if (user.role === "salesperson") navigate("/seller/dashboard");
      else navigate("/");
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const onSubmit = async (data) => {
    const payload = { ...data, role };
    const result = await dispatch(registerUser(payload));
    if (registerUser.fulfilled.match(result)) {
      toast.success("Account created successfully!");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 fade-in">
      <div className="max-w-lg w-full space-y-8 bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
        
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center text-2xl shadow-lg shadow-indigo-200 mb-4">
            🚀
          </div>
          <h2 className="font-heading font-extrabold text-3xl text-slate-900 tracking-tight">
            Create Account
          </h2>
          <p className="mt-2 text-sm text-slate-500 font-medium">
            Join thousands of shoppers and sellers on ShopMart
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setRole("customer")}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
              role === "customer"
                ? "bg-white text-indigo-600 shadow-md shadow-slate-200"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <FiUser className="text-base" /> Customer Account
          </button>
          <button
            type="button"
            onClick={() => setRole("salesperson")}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
              role === "salesperson"
                ? "bg-white text-indigo-600 shadow-md shadow-slate-200"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <FiBriefcase className="text-base" /> Vendor / Seller
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          
          {/* Name Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="firstName">First Name</label>
              <div className="relative">
                <input
                  id="firstName"
                  type="text"
                  placeholder="John"
                  className={`form-input pl-10 ${errors.firstName ? "error" : ""}`}
                  {...register("firstName", {
                    required: "First name is required",
                    minLength: { value: 3, message: "First name must be more than 2 characters" },
                  })}
                />
                <FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              {errors.firstName && <span className="form-error">{errors.firstName.message}</span>}
            </div>

            <div>
              <label className="form-label" htmlFor="lastName">Last Name</label>
              <div className="relative">
                <input
                  id="lastName"
                  type="text"
                  placeholder="Doe"
                  className={`form-input pl-10 ${errors.lastName ? "error" : ""}`}
                  {...register("lastName", {
                    required: "Last name is required",
                    minLength: { value: 3, message: "Last name must be more than 2 characters" },
                  })}
                />
                <FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              {errors.lastName && <span className="form-error">{errors.lastName.message}</span>}
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="form-label" htmlFor="email">Email Address</label>
            <div className="relative">
              <input
                id="email"
                type="email"
                placeholder="name@example.com"
                className={`form-input pl-10 ${errors.email ? "error" : ""}`}
                {...register("email", {
                  required: "Email is required",
                  pattern: {
                    value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                    message: "Please enter a valid email",
                  },
                })}
              />
              <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            {errors.email && <span className="form-error">{errors.email.message}</span>}
          </div>

          {/* Phone Number */}
          <div>
            <label className="form-label" htmlFor="phone">Phone Number (10 Digits Only)</label>
            <div className="relative">
              <input
                id="phone"
                type="tel"
                maxLength="10"
                placeholder="9876543210"
                className={`form-input pl-10 ${errors.phone ? "error" : ""}`}
                {...register("phone", {
                  pattern: {
                    value: /^[0-9]{10}$/,
                    message: "Phone number must be exactly 10 digits",
                  },
                })}
              />
              <FiPhone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            {errors.phone && <span className="form-error">{errors.phone.message}</span>}
          </div>

          {/* Salesperson Fields */}
          {role === "salesperson" && (
            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-3">
              <p className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
                🏪 Store Information
              </p>
              <div>
                <label className="form-label" htmlFor="storeName">Store Name</label>
                <div className="relative">
                  <input
                    id="storeName"
                    type="text"
                    placeholder="e.g. Apex Electronics"
                    className={`form-input pl-10 ${errors.storeName ? "error" : ""}`}
                    {...register("storeName", {
                      required: role === "salesperson" ? "Store name is required" : false,
                    })}
                  />
                  <FiBriefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
                {errors.storeName && <span className="form-error">{errors.storeName.message}</span>}
              </div>

              <div>
                <label className="form-label" htmlFor="storeDescription">Store Description (Optional)</label>
                <textarea
                  id="storeDescription"
                  rows="2"
                  placeholder="Describe your store and products..."
                  className="form-input"
                  {...register("storeDescription")}
                ></textarea>
              </div>
            </div>
          )}

          {/* Password */}
          <div>
            <label className="form-label" htmlFor="password">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className={`form-input pl-10 pr-10 ${errors.password ? "error" : ""}`}
                {...register("password", {
                  required: "Password is required",
                  minLength: { value: 8, message: "At least 8 characters" },
                  pattern: {
                    value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                    message: "Must contain 1 uppercase, 1 lowercase & 1 number",
                  },
                })}
              />
              <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password.message}</span>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="spinner w-4 h-4 border-2 border-white/30 border-t-white"></span>
                Creating account...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Register as {role === "salesperson" ? "Vendor" : "Customer"} <FiArrowRight />
              </span>
            )}
          </button>
        </form>

        {/* Login Link */}
        <div className="text-center pt-2 border-t border-slate-100">
          <p className="text-sm text-slate-500">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
