import jwt from "jsonwebtoken";

const DEFAULT_SECRET = "fallback_secret_resume_analyzer_2026";
const DEFAULT_EXPIRES_IN = "7d";

/**
 * Generate a signed JWT token
 * @param {string|object} payload - Data to embed in the token (e.g., userId, role)
 * @returns {string} - Signed JWT string
 */
export const generateToken = (payload) => {
  const secret = process.env.JWT_SECRET || DEFAULT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || DEFAULT_EXPIRES_IN;

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Verify a signed JWT token
 * @param {string} token - JWT string to verify
 * @returns {object} - Decoded payload
 */
export const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET || DEFAULT_SECRET;
  return jwt.verify(token, secret);
};

