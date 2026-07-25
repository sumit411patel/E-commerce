/**
 * @file server.js
 * @description HTTP server entry point.
 * Loads environment variables, connects to MongoDB, configures Cloudinary,
 * and starts the Express server. Handles graceful shutdown on SIGTERM/SIGINT.
 */

// Load environment variables FIRST before any other imports
require("dotenv").config();

const http = require("http");
const app = require("./app");
const { connectDB } = require("./src/config/database");
const { configureCloudinary } = require("./src/config/cloudinary");

const PORT = process.env.PORT || 5000;

/**
 * Bootstrap the server:
 * 1. Connect to MongoDB
 * 2. Configure Cloudinary
 * 3. Start listening
 */
const startServer = async () => {
  try {
    // 1. Connect to MongoDB
    await connectDB();

    // 2. Configure Cloudinary
    configureCloudinary();

    // 3. Create and start HTTP server
    const server = http.createServer(app);

    server.listen(PORT, () => {
      console.log(`\n🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
      console.log(`📡 API Base URL: http://localhost:${PORT}/api`);
      console.log(`💊 Health Check: http://localhost:${PORT}/api/health\n`);
    });

    // ─── Graceful Shutdown ────────────────────────────────────────────────────
    const shutdown = (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(() => {
        console.log("✅ HTTP server closed.");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    // ─── Unhandled Rejections & Exceptions ───────────────────────────────────
    process.on("unhandledRejection", (reason, promise) => {
      console.error("❌ Unhandled Promise Rejection:", reason);
      server.close(() => process.exit(1));
    });

    process.on("uncaughtException", (err) => {
      console.error("❌ Uncaught Exception:", err.message);
      process.exit(1);
    });
  } catch (error) {
    console.error("❌ Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
