import { getDatabaseStatus } from "../config/db.js";

/**
 * Health Controller
 * Provides health check endpoints to verify server uptime and database connectivity.
 */
export const getHealthStatus = (req, res) => {
  const dbStatus = getDatabaseStatus();

  return res.status(200).json({
    success: true,
    message: "Server is healthy and running smoothly",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(process.uptime()),
    database: dbStatus,
  });
};
