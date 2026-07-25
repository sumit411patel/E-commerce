/**
 * @file api.js
 * @description Global Axios instance with base configuration.
 * All API calls throughout the app use this instance so that:
 *  - Base URL is set in one place
 *  - Authorization header is attached automatically
 */
import axios from "axios";

let rawUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://localhost:5000/api";
rawUrl = rawUrl.replace(/\/+$/, "");
if (!rawUrl.endsWith("/api")) {
  rawUrl += "/api";
}
const API_BASE_URL = rawUrl;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Send cookies (for refresh tokens)
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // 15 second timeout
});

// ─── Request Interceptor ──────────────────────────────────────────────────────
// Attach the JWT access token from localStorage to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor ─────────────────────────────────────────────────────
// Handle token expiry — redirect to login on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    if (status === 401 || status === 403) {
      const message = error.response?.data?.message || "";
      if (status === 401 || status === 403 || message.toLowerCase().includes("blocked") || message.toLowerCase().includes("deactivated")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
