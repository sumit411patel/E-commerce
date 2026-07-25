/**
 * @file PublicOnlyRoute.jsx
 * @description Route wrapper component for guest-only authentication pages (login, register, forgot-password, reset-password).
 * If user is already logged in:
 *   - Admin -> Redirects to /admin/dashboard
 *   - Salesperson -> Redirects to /seller/dashboard
 *   - Customer -> Redirects to / (Home page)
 */

import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

const PublicOnlyRoute = () => {
  const { isAuthenticated, user, loading } = useSelector((state) => state.auth);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <div className="spinner mb-4"></div>
        <p className="text-slate-500 font-medium">Checking session status...</p>
      </div>
    );
  }

  if (isAuthenticated && user) {
    if (user.role === "admin") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (user.role === "salesperson") {
      return <Navigate to="/seller/dashboard" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default PublicOnlyRoute;
