/**
 * @file NotFoundPage.jsx
 * @description 404 — Page Not Found component.
 * Displayed when no route matches the current URL.
 */

import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        textAlign: "center",
        background: "linear-gradient(135deg, #ede9fe 0%, #dbeafe 100%)",
      }}
    >
      <div style={{ fontSize: "6rem", marginBottom: "1rem" }}>🔍</div>
      <h1
        style={{
          fontFamily: "Outfit, sans-serif",
          fontSize: "clamp(3rem, 8vw, 6rem)",
          fontWeight: 800,
          color: "#6366f1",
          lineHeight: 1,
          marginBottom: "0.5rem",
        }}
      >
        404
      </h1>
      <p
        style={{
          fontFamily: "Outfit, sans-serif",
          fontSize: "1.5rem",
          fontWeight: 700,
          color: "#1e293b",
          marginBottom: "0.75rem",
        }}
      >
        Page Not Found
      </p>
      <p
        style={{
          color: "#64748b",
          fontSize: "1rem",
          maxWidth: "380px",
          lineHeight: 1.7,
          marginBottom: "2rem",
        }}
      >
        Oops! The page you're looking for doesn't exist or has been moved.
      </p>
      <Link
        to="/"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          background: "linear-gradient(135deg, #6366f1, #4f46e5)",
          color: "#ffffff",
          padding: "0.875rem 2rem",
          borderRadius: "10px",
          fontWeight: 600,
          fontSize: "1rem",
          textDecoration: "none",
          boxShadow: "0 4px 14px rgba(99,102,241,0.4)",
        }}
      >
        🏠 Back to Home
      </Link>
    </div>
  );
}

export default NotFoundPage;
