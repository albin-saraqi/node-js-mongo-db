/**
 * Authentication Middleware
 * 
 * Verifies JWT tokens and attaches user information to the request object
 */

const jwt = require("jsonwebtoken");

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
      error: "Access token required. Please provide a token in the Authorization header.",
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        success: false,
        error: "Invalid or expired token",
      });
    }

    req.user = decoded; // Attach user info (userId, email) to request
    next();
  });
};

module.exports = { authenticateToken };

