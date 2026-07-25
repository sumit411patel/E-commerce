/**
 * @file ProfilePage.jsx
 * @description User Profile Settings Page — Edit account details (First Name, Last Name, Phone, Store Info) & update password.
 */

import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateProfile } from "../../redux/slices/authSlice";
import api from "../../services/api";
import { toast } from "react-hot-toast";
import {
  FiUser,
  FiMail,
  FiPhone,
  FiBriefcase,
  FiLock,
  FiShield,
  FiCheckCircle,
  FiSave,
  FiKey
} from "react-icons/fi";

const ProfilePage = () => {
  const dispatch = useDispatch();
  const { user, loading } = useSelector((state) => state.auth);

  // Profile Form State
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [storeName, setStoreName] = useState(user?.storeName || "");
  const [storeDescription, setStoreDescription] = useState(user?.storeDescription || "");
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setUpdatingProfile(true);

    try {
      const payload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
      };

      if (user?.role === "salesperson") {
        payload.storeName = storeName.trim();
        payload.storeDescription = storeDescription.trim();
      }

      const res = await dispatch(updateProfile(payload));
      if (updateProfile.fulfilled.match(res)) {
        toast.success("Profile details updated successfully!");
      } else {
        toast.error(res.payload || "Failed to update profile.");
      }
    } catch {
      toast.error("Failed to update profile.");
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    setUpdatingPassword(true);
    try {
      await api.patch("/auth/update-password", {
        currentPassword,
        newPassword,
      });
      toast.success("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update password.");
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-8">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-8 rounded-3xl shadow-xl border border-indigo-900/40 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-900/60 border border-indigo-700/60 flex items-center justify-center font-black text-2xl text-indigo-300">
            {user?.firstName ? user.firstName.charAt(0).toUpperCase() : "U"}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-500/30 text-indigo-300 border border-indigo-400/30">
                {user?.role === "salesperson" ? "Vendor / Seller" : user?.role} Account
              </span>
            </div>
            <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
              {user?.firstName} {user?.lastName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium mt-0.5">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Grid: Edit Profile (Left) & Change Password (Right) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Edit Profile Details */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
          <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <FiUser className="text-indigo-600" /> Account Details
          </h3>

          <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label" htmlFor="firstName">First Name</label>
                <input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="form-input text-xs"
                  required
                />
              </div>
              <div>
                <label className="form-label" htmlFor="lastName">Last Name</label>
                <input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="form-input text-xs"
                  required
                />
              </div>
            </div>

            <div>
              <label className="form-label" htmlFor="email">Email Address (Read-only)</label>
              <input
                id="email"
                type="email"
                value={user?.email || ""}
                disabled
                className="form-input text-xs bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="form-label" htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="form-input text-xs"
              />
            </div>

            {/* Vendor Specific Store Information */}
            {user?.role === "salesperson" && (
              <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-3">
                <p className="font-bold text-indigo-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <FiBriefcase /> Store Details
                </p>
                <div>
                  <label className="form-label" htmlFor="storeName">Store Name</label>
                  <input
                    id="storeName"
                    type="text"
                    placeholder="e.g. Apex Electronics Ltd"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="storeDescription">Store Description</label>
                  <textarea
                    id="storeDescription"
                    rows="2"
                    placeholder="Describe your products..."
                    value={storeDescription}
                    onChange={(e) => setStoreDescription(e.target.value)}
                    className="form-input text-xs"
                  ></textarea>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={updatingProfile}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-2xl shadow-md shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
            >
              <FiSave /> {updatingProfile ? "Saving Changes..." : "Save Profile Details"}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5">
          <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <FiKey className="text-purple-600" /> Security & Password
          </h3>

          <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
            <div>
              <label className="form-label" htmlFor="currentPassword">Current Password</label>
              <input
                id="currentPassword"
                type="password"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="form-input text-xs"
                required
              />
            </div>

            <div>
              <label className="form-label" htmlFor="newPassword">New Password (Min 8 characters)</label>
              <input
                id="newPassword"
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="form-input text-xs"
                required
              />
            </div>

            <div>
              <label className="form-label" htmlFor="confirmPassword">Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="form-input text-xs"
                required
              />
            </div>

            <button
              type="submit"
              disabled={updatingPassword}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-2xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <FiLock /> {updatingPassword ? "Updating Password..." : "Update Security Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
