/**
 * @file ResetPasswordPage.jsx
 * @description Reset Password form. Requires valid OTP verification state.
 * Direct URL access without OTP verification is strictly blocked.
 */

import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import api from "../../services/api";
import { toast } from "react-hot-toast";
import { FiLock, FiEye, FiEyeOff, FiCheckCircle, FiAlertCircle } from "react-icons/fi";

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const resetToken = location.state?.resetToken;
  const email = location.state?.email;
  const isVerified = location.state?.isVerified;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // STRICT URL GUARD: Prevent direct URL access if OTP has not been verified
  useEffect(() => {
    if (!resetToken || !isVerified || !email) {
      toast.error("Access Denied! You must verify your email OTP before creating a new password.");
      navigate("/forgot-password", { replace: true });
    }
  }, [resetToken, isVerified, email, navigate]);

  if (!resetToken || !isVerified || !email) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 text-center max-w-sm w-full space-y-4">
          <FiAlertCircle className="text-4xl text-rose-500 mx-auto" />
          <h3 className="font-heading font-extrabold text-xl text-slate-800">Access Restricted</h3>
          <p className="text-xs text-slate-500">
            You are being redirected to request an OTP code first...
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match. Please verify both fields.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/reset-password", {
        email,
        resetToken,
        newPassword,
      });

      toast.success("Password updated successfully! Redirecting to login...");
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update password. Session may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 fade-in">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
        
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl mb-4 shadow-sm">
            🔒
          </div>
          <h2 className="font-heading font-extrabold text-3xl text-slate-900 tracking-tight">
            Create New Password
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            OTP Verified for <span className="font-bold text-slate-700">{email}</span>. Set your new login password below.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* New Password */}
          <div>
            <label className="form-label" htmlFor="newPassword">New Password</label>
            <div className="relative">
              <input
                id="newPassword"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="form-input pl-10 pr-10 text-sm"
                required
                minLength={8}
              />
              <FiLock className="absolute left-3.5 top-3.5 text-slate-400 text-base" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Minimum 8 characters</span>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="form-label" htmlFor="confirmPassword">Confirm New Password</label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="form-input pl-10 pr-10 text-sm"
                required
                minLength={8}
              />
              <FiLock className="absolute left-3.5 top-3.5 text-slate-400 text-base" />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="spinner w-4 h-4 border-2 border-white/30 border-t-white"></span> Updating Password...
              </span>
            ) : (
              <span className="flex items-center gap-2"><FiCheckCircle className="text-lg" /> Update Password</span>
            )}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100">
          <Link to="/login" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
