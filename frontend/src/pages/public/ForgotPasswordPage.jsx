/**
 * @file ForgotPasswordPage.jsx
 * @description Password recovery request page.
 */

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { toast } from "react-hot-toast";
import { FiMail, FiKey, FiArrowRight, FiShield, FiRefreshCw } from "react-icons/fi";

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = Enter Email, 2 = Verify OTP
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  // Step 1: Send OTP to Email
  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!email.trim() || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim())) {
      toast.error("Please enter a valid registered email address.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      toast.success(`6-digit OTP sent to ${email.trim()}! Please check your inbox.`);
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send OTP to email.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify 6-digit OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (!otp.trim() || otp.trim().length !== 6) {
      toast.error("Please enter a valid 6-digit OTP code.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/verify-otp", {
        email: email.trim(),
        otp: otp.trim(),
      });

      const { resetToken } = res.data.data;
      toast.success("OTP verified! Please set your new password.");

      // Navigate to Update Password page WITH verified state flag
      navigate("/reset-password", {
        state: {
          resetToken,
          email: email.trim(),
          isVerified: true,
        },
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid or expired OTP code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 fade-in">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
        
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl mb-4 shadow-sm">
            {step === 1 ? "📧" : "🔐"}
          </div>
          <h2 className="font-heading font-extrabold text-3xl text-slate-900 tracking-tight">
            {step === 1 ? "Forgot Password" : "Verify Email OTP"}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {step === 1
              ? "Enter your registered email address to receive a 6-digit verification OTP."
              : `Enter the 6-digit OTP code sent to ${email}`}
          </p>
        </div>

        {/* STEP 1: Enter Email */}
        {step === 1 && (
          <form onSubmit={handleSendOTP} className="space-y-5">
            <div>
              <label className="form-label" htmlFor="email">Registered Email Address</label>
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input pl-10 text-sm"
                  required
                />
                <FiMail className="absolute left-3.5 top-3.5 text-slate-400 text-base" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="spinner w-4 h-4 border-2 border-white/30 border-t-white"></span> Sending OTP...
                </span>
              ) : (
                <span className="flex items-center gap-2">Send 6-Digit OTP <FiArrowRight /></span>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: Verify 6-digit OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOTP} className="space-y-5">
            <div>
              <label className="form-label" htmlFor="otp">6-Digit Verification OTP Code</label>
              <div className="relative">
                <input
                  id="otp"
                  type="text"
                  maxLength="6"
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  className="form-input pl-10 text-center font-mono font-bold text-xl tracking-[6px]"
                  required
                />
                <FiKey className="absolute left-3.5 top-3.5 text-slate-400 text-base" />
              </div>
              <span className="text-[11px] text-slate-400 mt-1.5 block text-center">
                Check your email inbox & spam folder for the 6-digit code.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-200 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="spinner w-4 h-4 border-2 border-white/30 border-t-white"></span> Verifying OTP...
                </span>
              ) : (
                <span className="flex items-center gap-2"><FiShield className="text-lg" /> Verify OTP & Continue</span>
              )}
            </button>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
              >
                Change Email
              </button>
              <button
                type="button"
                onClick={handleSendOTP}
                className="text-indigo-600 hover:text-indigo-700 font-bold flex items-center gap-1 cursor-pointer"
              >
                <FiRefreshCw className="text-xs" /> Resend OTP
              </button>
            </div>
          </form>
        )}

        <div className="text-center pt-2 border-t border-slate-100">
          <Link to="/login" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
