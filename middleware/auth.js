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

/**
 * Database instance - will be set by server.js
 */
let db;
const setDb = (database) => {
  db = database;
};

/**
 * Middleware to check if user owns a resource
 * Must be used after authenticateToken
 * @param {string} resourceType - 'post' or 'comment'
 * @param {string} idParam - Route parameter name (default: 'id')
 */
const checkResourceOwnership = (resourceType, idParam = "id") => {
  return async (req, res, next) => {
    try {
      // Admins can access any resource
      if (req.user.role === "admin") {
        return next();
      }

      const resourceId = req.params[idParam];

      if (!ObjectId.isValid(resourceId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid resource ID format",
        });
      }

      let resource;
      let ownerField;

      if (resourceType === "post") {
        resource = await db.collection("posts").findOne({
          _id: new ObjectId(resourceId),
        });
        ownerField = "authorId";
      } else if (resourceType === "comment") {
        resource = await db.collection("comments").findOne({
          _id: new ObjectId(resourceId),
        });
        ownerField = "userId";
      } else {
        return res.status(500).json({
          success: false,
          error: "Invalid resource type",
        });
      }

      if (!resource) {
        return res.status(404).json({
          success: false,
          error: `${resourceType} not found`,
        });
      }

      // Check if user owns the resource
      const resourceOwnerId = resource[ownerField].toString();
      if (resourceOwnerId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: "Access denied. You can only modify your own resources.",
        });
      }

      // Attach resource to request for use in route handlers
      req.resource = resource;
      next();
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  checkResourceOwnership,
  setDb,
};
