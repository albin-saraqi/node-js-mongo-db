/**
 * User Routes
 *
 * Handles all user-related endpoints
 */

const express = require("express");
const { ObjectId } = require("mongodb");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { getDb } = require("../config/database");

const router = express.Router();

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Get all users (requires authentication)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: number
 *                   example: 3
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
    const users = await db.collection("users").find({}).toArray();
    const usersWithoutPassword = users.map(({ password, ...user }) => user);
    res.json({
      success: true,
      count: usersWithoutPassword.length,
      data: usersWithoutPassword,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Get a specific user by ID (requires authentication)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID (ObjectId)
 *         example: "507f1f77bcf86cd799439011"
 *     responses:
 *       200:
 *         description: User details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Invalid user ID format
 *       401:
 *         description: Authentication required
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
    const userId = req.params.id;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid user ID format",
      });
    }

    const user = await db.collection("users").findOne({
      _id: new ObjectId(userId),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: userWithoutPassword,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @swagger
 * /api/users/{id}/posts:
 *   get:
 *     summary: Get all posts by a specific user (requires authentication)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID (ObjectId)
 *         example: "507f1f77bcf86cd799439011"
 *     responses:
 *       200:
 *         description: List of posts by the user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: number
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Post'
 *       400:
 *         description: Invalid user ID format
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
router.get("/:id/posts", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
    const userId = req.params.id;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid user ID format",
      });
    }

    const posts = await db
      .collection("posts")
      .find({
        authorId: new ObjectId(userId),
      })
      .toArray();

    res.json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @swagger
 * /api/users/{id}/role:
 *   put:
 *     summary: Update a user's role (requires admin authentication)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID (ObjectId)
 *         example: "507f1f77bcf86cd799439011"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - role
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [admin, user]
 *                 example: "admin"
 *     responses:
 *       200:
 *         description: User role updated successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied (admin only)
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.put(
  "/:id/role",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const db = getDb();
      const userId = req.params.id;
      const { role } = req.body;

      if (!ObjectId.isValid(userId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid user ID format",
        });
      }

      if (!role) {
        return res.status(400).json({
          success: false,
          error: "Role is required",
        });
      }

      if (role !== "admin" && role !== "user") {
        return res.status(400).json({
          success: false,
          error: "Role must be either 'admin' or 'user'",
        });
      }

      const user = await db.collection("users").findOne({
        _id: new ObjectId(userId),
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: "User not found",
        });
      }

      await db.collection("users").updateOne(
        { _id: new ObjectId(userId) },
        {
          $set: {
            role,
            updatedAt: new Date(),
          },
        }
      );

      const updatedUser = await db.collection("users").findOne({
        _id: new ObjectId(userId),
      });

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: "User not found after update",
        });
      }

      const { password, ...userWithoutPassword } = updatedUser;

      res.json({
        success: true,
        message: "User role updated successfully",
        data: userWithoutPassword,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Delete a user (requires admin authentication)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID (ObjectId)
 *         example: "507f1f77bcf86cd799439011"
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       400:
 *         description: Invalid user ID format
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied (admin only)
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const db = getDb();
      const userId = req.params.id;

      if (!ObjectId.isValid(userId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid user ID format",
        });
      }

      const user = await db.collection("users").findOne({
        _id: new ObjectId(userId),
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: "User not found",
        });
      }

      await db.collection("users").deleteOne({
        _id: new ObjectId(userId),
      });

      res.json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

module.exports = router;
