import { verifyToken } from "../utils/jwt.js";
import User from "../models/User.js";

/**
 * Middleware: Protect routes and verify JWT authentication
 */
export const protectRoute = async (req, res, next) => {
  try {
    let token;

    // Check for Authorization header with Bearer token
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication failed: No token provided.",
      });
    }

    // Verify token
    const decoded = verifyToken(token);

    // If database is available, fetch latest user record; otherwise pass decoded payload
    if (User.db?.readyState === 1) {
      const user = await User.findById(decoded.id).select("-password");
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Authentication failed: User no longer exists.",
        });
      }
      req.user = user;
    } else {
      req.user = {
        _id: decoded.id,
        id: decoded.id,
        name: decoded.name || "Candidate",
        email: decoded.email,
        role: decoded.role,
      };
    }

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Authentication failed: Token has expired. Please log in again.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Authentication failed: Invalid token.",
      error: error.message,
    });
  }
};

