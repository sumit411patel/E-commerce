/**
 * @file database.js
 * @description MongoDB connection configuration using Mongoose.
 * Handles connection retry logic and provides clean connection/disconnection utilities.
 */

const mongoose = require("mongoose");
const dns = require("dns");

// Configure DNS servers for reliable SRV resolution on Windows
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (err) {
  console.warn("Could not override DNS servers:", err.message);
}

/**
 * Connect to MongoDB.
 * Exits the process if the initial connection fails (critical startup dependency).
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      // Options handled automatically by Mongoose 7+
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Handle connection events after initial connect
    mongoose.connection.on("disconnected", () => {
      console.warn("⚠️  MongoDB disconnected. Attempting to reconnect...");
    });

    mongoose.connection.on("reconnected", () => {
      console.log("✅ MongoDB reconnected.");
    });

    mongoose.connection.on("error", (err) => {
      console.error(`❌ MongoDB connection error: ${err.message}`);
    });
  } catch (error) {
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    process.exit(1); // Stop the server if DB is unreachable at startup
  }
};

/**
 * Disconnect from MongoDB gracefully.
 * Used in tests or graceful shutdown.
 */
const disconnectDB = async () => {
  await mongoose.connection.close();
  console.log("🔌 MongoDB connection closed.");
};

module.exports = { connectDB, disconnectDB };
