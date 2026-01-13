/**
 * Authentication & Authorization Middleware
 *
 * Verifies JWT tokens and provides role-based access control
 */

const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");

/**
 * Middleware to verify JWT token from Authorization header
 * Attaches decoded user info to req.user
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error:
        "Access token required. Please provide a token in the Authorization header.",
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        success: false,
        error: "Invalid or expired token",
      });
    }

    req.user = decoded; // Attach user info (userId, email, role) to request
    next();
  });
};

/**
 * Authorization middleware - restricts access to specific roles
 * @param {...string} roles - Roles allowed to access the route
 * @example authorizeRoles('admin') or authorizeRoles('admin', 'user')
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: "Authentication required",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: "Access denied. Insufficient permissions.",
      });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRoles,
};
