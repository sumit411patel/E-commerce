/**
 * @file ProtectedRoute.jsx
 * @description Route wrapper component enforcing authentication and role authorization.
 */

import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

/**
 * @param {Object} props
 * @param {Array<string>} [props.allowedRoles] - Optional list of allowed roles e.g. ['admin', 'salesperson']
 */
const ProtectedRoute = ({ allowedRoles }) => {
  const { isAuthenticated, user, loading } = useSelector((state) => state.auth);
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <div className="spinner mb-4"></div>
        <p className="text-slate-500 font-medium">Verifying authorization...</p>
      </div>
    );
  }

  // Not authenticated -> redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role permissions if specified
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect unauthorized user to their respective default dashboard or home
    if (user.role === "admin") return <Navigate to="/admin/dashboard" replace />;
    if (user.role === "salesperson") return <Navigate to="/seller/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
