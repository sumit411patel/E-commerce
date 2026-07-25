/**
 * @file AdminUsersPage.jsx
 * @description Admin User Management Page.
 * Search users, filter by role, block/unblock accounts, change roles, and register new Sales Person (Vendor) accounts.
 */

import React, { useEffect, useState } from "react";
import api from "../../services/api";
import { toast } from "react-hot-toast";
import {
  FiUsers,
  FiSearch,
  FiUserPlus,
  FiShield,
  FiLock,
  FiUnlock,
  FiX,
  FiCheckCircle,
  FiBriefcase
} from "react-icons/fi";

const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Create Sales Person modal
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/users");
      setUsers(res.data.data.users);
    } catch {
      toast.error("Failed to load users list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleBlock = async (userId, isCurrentlyBlocked) => {
    try {
      const res = await api.patch(`/users/${userId}/toggle-block`);
      toast.success(res.data?.message || (isCurrentlyBlocked ? "User account unblocked!" : "User account blocked!"));
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update user block status.");
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    try {
      await api.patch(`/users/${userId}/role`, { role: newRole });
      toast.success(`Role changed to ${newRole}`);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update role.");
    }
  };

  const handleCreateSalesperson = async (e) => {
    e.preventDefault();
    try {
      await api.post("/users/salesperson", {
        firstName,
        lastName,
        email,
        phone,
        password,
        storeName,
        storeDescription,
      });
      toast.success("Sales Person (Vendor) account created!");
      setShowVendorModal(false);
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setStoreName("");
      setStoreDescription("");
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create salesperson.");
    }
  };

  const filteredUsers = users.filter((u) => {
    const searchMatch =
      u.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const roleMatch = roleFilter === "all" || u.role === roleFilter;
    return searchMatch && roleMatch;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 fade-in">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <FiUsers /> User Access Control
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">
            Platform User Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage customers, vendors (salespersons), roles & account block status
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-md w-full">
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
          />
          <FiSearch className="absolute left-3.5 top-3 text-slate-400" />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {["all", "customer", "salesperson", "admin"].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                roleFilter === r
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 font-medium text-sm">Loading users list...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FiUsers className="text-4xl text-slate-300 mx-auto" />
            <h3 className="font-heading font-extrabold text-lg text-slate-800">No Users Found</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">User</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((userDoc) => (
                  <tr key={userDoc._id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* User */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-700 font-bold flex items-center justify-center text-xs">
                          {userDoc.firstName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-xs">
                            {userDoc.firstName} {userDoc.lastName}
                          </p>
                          {userDoc.storeName && (
                            <p className="text-[11px] text-purple-600 font-medium flex items-center gap-1">
                              <FiBriefcase /> {userDoc.storeName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-medium text-slate-800">{userDoc.email}</p>
                      <p className="text-slate-400">{userDoc.phone}</p>
                    </td>

                    {/* Role Selector */}
                    <td className="py-3.5 px-4">
                      <select
                        value={userDoc.role}
                        onChange={(e) => handleChangeRole(userDoc._id, e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs font-bold text-slate-800 focus:outline-none"
                      >
                        <option value="customer">Customer</option>
                        <option value="salesperson">Sales Person (Vendor)</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      {userDoc.isActive === false ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100">
                          <FiLock /> Blocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <FiCheckCircle /> Active
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleToggleBlock(userDoc._id, userDoc.isActive === false)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          userDoc.isActive === false
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                        }`}
                      >
                        {userDoc.isActive === false ? "Unblock Account" : "Block User"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsersPage;
