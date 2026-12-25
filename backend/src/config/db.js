import mongoose from "mongoose";

/**
 * Connect to MongoDB database using Mongoose.
 * Supports connection caching and detailed event logging.
 */
export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn("⚠️  [Database Warning] MONGODB_URI is not defined in environment variables. Database features will remain inactive until configured.");
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000, // Quick 2s timeout to avoid blocking server boot
    });

    console.log(`✅ [Database] MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`❌ [Database Error] Failed to connect to MongoDB: ${error.message}`);
    return false;
  }
};

// Mongoose Connection Lifecycle Listeners
mongoose.connection.on("connected", () => {
  console.log("📡 [Mongoose] Connection established successfully.");
});

mongoose.connection.on("error", (err) => {
  console.error(`⚠️  [Mongoose] Runtime connection error: ${err.message}`);
});

mongoose.connection.on("disconnected", () => {
  console.log("🔌 [Mongoose] Connection disconnected.");
});

// Helper function to return database status for health endpoints
export const getDatabaseStatus = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  const stateCode = mongoose.connection.readyState;
  return {
    state: states[stateCode] || "unknown",
    isConnected: stateCode === 1,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
};

export default connectDB;

