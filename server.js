/**
 * Express.js Server with MongoDB
 *
 * This server provides endpoints for authentication, authorization, and CRUD operations:
 *
 * Authentication:
 * - POST /api/auth/register - Register a new user
 * - POST /api/auth/login - Login and get JWT token
 *
 * Users (Protected):
 * - GET /api/users - Get all users (requires auth)
 * - GET /api/users/:id - Get a specific user (requires auth)
 * - GET /api/users/:id/posts - Get all posts by a user (requires auth)
 * - PUT /api/users/:id/role - Update user role (requires admin auth)
 * - DELETE /api/users/:id - Delete a user (requires admin auth)
 *
 * Posts:
 * - GET /api/posts - Get all posts (PUBLIC)
 * - GET /api/posts/:id - Get a specific post (PUBLIC)
 * - GET /api/posts/:id/comments - Get all comments for a post (requires auth)
 * - GET /api/posts/:id/full - Get post with author and comments (requires auth)
 * - POST /api/posts - Create a post (requires auth)
 * - PUT /api/posts/:id - Update a post (requires auth + ownership)
 * - DELETE /api/posts/:id - Delete a post (requires auth + ownership/admin)
 *
 * Comments:
 * - GET /api/comments - Get all comments (requires auth)
 * - GET /api/comments/:id - Get a specific comment (requires auth)
 * - POST /api/comments - Create a comment (requires auth)
 * - PUT /api/comments/:id - Update a comment (requires auth + ownership)
 * - DELETE /api/comments/:id - Delete a comment (requires auth + ownership/admin)
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger.config");
const { router: authRouter, setDb: setAuthDb } = require("./routes/auth");
const {
  authenticateToken,
  authorizeRoles,
  checkResourceOwnership,
  setDb: setAuthMiddlewareDb,
} = require("./middleware/auth");

const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
const DB_NAME = process.env.DB_NAME || "myAppDB";

// JWT Secret validation
if (!process.env.JWT_SECRET) {
  console.error("✗ JWT_SECRET environment variable is required");
  console.error("  Please set JWT_SECRET in your .env file");
  console.error("  Example: JWT_SECRET=your-secret-key-here");
  process.exit(1);
}

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(express.json());

// Swagger Documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "MongoDB Express API Documentation",
    swaggerOptions: {
      persistAuthorization: true, // Persist authorization across page refreshes
    },
  })
);

// MongoDB connection
let db;

async function connectToMongoDB() {
  try {
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db(DB_NAME);
    console.log(`✓ Connected to MongoDB: ${DB_NAME}`);

    // Set database instance for auth routes and middleware
    setAuthDb(db);
    setAuthMiddlewareDb(db);
  } catch (error) {
    console.error("✗ MongoDB connection error:", error);
    process.exit(1);
  }
}

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

app.use("/api/auth", authRouter);

// ============================================================================
// USERS ROUTES
// ============================================================================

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
app.get("/api/users", authenticateToken, async (req, res) => {
  try {
    const users = await db.collection("users").find({}).toArray();
    // Remove password field from all users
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Authentication required
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
app.get("/api/users/:id", authenticateToken, async (req, res) => {
  try {
    const userId = req.params.id;

    // Validate ObjectId format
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

    // Remove password field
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
app.get("/api/users/:id/posts", authenticateToken, async (req, res) => {
  try {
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "User role updated successfully"
 *                 data:
 *                   $ref: '#/components/schemas/User'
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
app.put(
  "/api/users/:id/role",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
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

      // Fetch updated user
      const updatedUser = await db.collection("users").findOne({
        _id: new ObjectId(userId),
      });

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: "User not found after update",
        });
      }

      // Remove password from response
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "User deleted successfully"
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
app.delete(
  "/api/users/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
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

      // Delete the user
      await db.collection("users").deleteOne({
        _id: new ObjectId(userId),
      });

      // Optionally: Delete all posts and comments by this user
      // Uncomment if you want cascade delete
      // await db.collection("posts").deleteMany({
      //   authorId: new ObjectId(userId),
      // });
      // await db.collection("comments").deleteMany({
      //   userId: new ObjectId(userId),
      // });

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

// ============================================================================
// POSTS ROUTES
// ============================================================================

/**
 * @swagger
 * /api/posts:
 *   get:
 *     summary: Get all posts
 *     tags: [Posts]
 *     parameters:
 *       - in: query
 *         name: authorId
 *         schema:
 *           type: string
 *         description: Filter posts by author ID (ObjectId)
 *         example: "507f1f77bcf86cd799439011"
 *     responses:
 *       200:
 *         description: List of posts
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
 *                     $ref: '#/components/schemas/Post'
 *       400:
 *         description: Invalid authorId format
 *       500:
 *         description: Server error
 */
app.get("/api/posts", async (req, res) => {
  try {
    let query = {};

    // Optional filter by authorId
    if (req.query.authorId) {
      if (!ObjectId.isValid(req.query.authorId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid authorId format",
        });
      }
      query.authorId = new ObjectId(req.query.authorId);
    }

    const posts = await db.collection("posts").find(query).toArray();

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
 * /api/posts/{id}:
 *   get:
 *     summary: Get a specific post by ID
 *     tags: [Posts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID (ObjectId)
 *         example: "507f1f77bcf86cd799439021"
 *     responses:
 *       200:
 *         description: Post details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Post'
 *       400:
 *         description: Invalid post ID format
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
app.get("/api/posts/:id", async (req, res) => {
  try {
    const postId = req.params.id;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid post ID format",
      });
    }

    const post = await db.collection("posts").findOne({
      _id: new ObjectId(postId),
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    res.json({
      success: true,
      data: post,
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
 * /api/posts/{id}/comments:
 *   get:
 *     summary: Get all comments for a specific post (requires authentication)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID (ObjectId)
 *         example: "507f1f77bcf86cd799439021"
 *     responses:
 *       200:
 *         description: List of comments for the post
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
 *                     $ref: '#/components/schemas/Comment'
 *       400:
 *         description: Invalid post ID format
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
app.get("/api/posts/:id/comments", authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid post ID format",
      });
    }

    const comments = await db
      .collection("comments")
      .find({
        postId: new ObjectId(postId),
      })
      .toArray();

    res.json({
      success: true,
      count: comments.length,
      data: comments,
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
 * /api/posts/{id}/full:
 *   get:
 *     summary: Get a post with its author and comments (full details) (requires authentication)
 *     description: Returns a post with joined author information and all comments using MongoDB aggregation
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID (ObjectId)
 *         example: "507f1f77bcf86cd799439021"
 *     responses:
 *       200:
 *         description: Post with author and comments
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                     title:
 *                       type: string
 *                     content:
 *                       type: string
 *                     likes:
 *                       type: number
 *                     author:
 *                       type: object
 *                       properties:
 *                         _id:
 *                           type: string
 *                         name:
 *                           type: string
 *                         email:
 *                           type: string
 *                     comments:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Comment'
 *       400:
 *         description: Invalid post ID format
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
app.get("/api/posts/:id/full", authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid post ID format",
      });
    }

    const result = await db
      .collection("posts")
      .aggregate([
        {
          $match: { _id: new ObjectId(postId) },
        },
        {
          $lookup: {
            from: "users",
            localField: "authorId",
            foreignField: "_id",
            as: "author",
          },
        },
        {
          $unwind: {
            path: "$author",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "comments",
            localField: "_id",
            foreignField: "postId",
            as: "comments",
          },
        },
        {
          $project: {
            title: 1,
            content: 1,
            likes: 1,
            createdAt: 1,
            updatedAt: 1,
            author: {
              _id: "$author._id",
              name: "$author.name",
              email: "$author.email",
            },
            comments: 1,
          },
        },
      ])
      .toArray();

    if (result.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    res.json({
      success: true,
      data: result[0],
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
 * /api/posts:
 *   post:
 *     summary: Create a new post (requires authentication)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - content
 *             properties:
 *               title:
 *                 type: string
 *                 example: "My New Post"
 *               content:
 *                 type: string
 *                 example: "This is the content of my post"
 *     responses:
 *       201:
 *         description: Post created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Post created successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Post'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
app.post("/api/posts", authenticateToken, async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        error: "Title and content are required",
      });
    }

    const newPost = {
      title,
      content,
      authorId: new ObjectId(req.user.userId),
      likes: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("posts").insertOne(newPost);

    const createdPost = await db.collection("posts").findOne({
      _id: result.insertedId,
    });

    res.status(201).json({
      success: true,
      message: "Post created successfully",
      data: createdPost,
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
 * /api/posts/{id}:
 *   put:
 *     summary: Update a post (requires authentication + ownership)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID (ObjectId)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - content
 *             properties:
 *               title:
 *                 type: string
 *               content:
 *                 type: string
 *     responses:
 *       200:
 *         description: Post updated successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied (not owner)
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
app.put("/api/posts/:id", authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const { title, content } = req.body;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid post ID format",
      });
    }

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        error: "Title and content are required",
      });
    }

    const post = await db.collection("posts").findOne({
      _id: new ObjectId(postId),
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    if (post.authorId.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        error: "Access denied. You can only update your own posts.",
      });
    }

    const result = await db.collection("posts").findOneAndUpdate(
      { _id: new ObjectId(postId) },
      {
        $set: {
          title,
          content,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    res.json({
      success: true,
      message: "Post updated successfully",
      data: result.value,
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
 * /api/posts/{id}:
 *   delete:
 *     summary: Delete a post (requires authentication + ownership)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID (ObjectId)
 *     responses:
 *       200:
 *         description: Post deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied (not owner)
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
app.delete("/api/posts/:id", authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid post ID format",
      });
    }

    const post = await db.collection("posts").findOne({
      _id: new ObjectId(postId),
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    if (post.authorId.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        error: "Access denied. You can only delete your own posts.",
      });
    }

    await db.collection("posts").deleteOne({ _id: new ObjectId(postId) });

    res.json({
      success: true,
      message: "Post deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ============================================================================
// COMMENTS ROUTES
// ============================================================================

/**
 * @swagger
 * /api/comments:
 *   get:
 *     summary: Get all comments (requires authentication)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: postId
 *         schema:
 *           type: string
 *         description: Filter comments by post ID (ObjectId)
 *         example: "507f1f77bcf86cd799439021"
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         description: Filter comments by user ID (ObjectId)
 *         example: "507f1f77bcf86cd799439012"
 *     responses:
 *       200:
 *         description: List of comments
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
 *                   example: 5
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Comment'
 *       400:
 *         description: Invalid query parameter format
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
app.get("/api/comments", authenticateToken, async (req, res) => {
  try {
    let query = {};

    if (req.query.postId) {
      if (!ObjectId.isValid(req.query.postId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid postId format",
        });
      }
      query.postId = new ObjectId(req.query.postId);
    }

    if (req.query.userId) {
      if (!ObjectId.isValid(req.query.userId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid userId format",
        });
      }
      query.userId = new ObjectId(req.query.userId);
    }

    const comments = await db.collection("comments").find(query).toArray();

    res.json({
      success: true,
      count: comments.length,
      data: comments,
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
 * /api/comments/{id}:
 *   get:
 *     summary: Get a specific comment by ID (requires authentication)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID (ObjectId)
 *         example: "507f1f77bcf86cd799439031"
 *     responses:
 *       200:
 *         description: Comment details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Comment'
 *       400:
 *         description: Invalid comment ID format
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Comment not found
 *       500:
 *         description: Server error
 */
app.get("/api/comments/:id", authenticateToken, async (req, res) => {
  try {
    const commentId = req.params.id;

    if (!ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid comment ID format",
      });
    }

    const comment = await db.collection("comments").findOne({
      _id: new ObjectId(commentId),
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        error: "Comment not found",
      });
    }

    res.json({
      success: true,
      data: comment,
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
 * /api/comments:
 *   post:
 *     summary: Create a new comment (requires authentication)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - postId
 *               - content
 *             properties:
 *               postId:
 *                 type: string
 *                 example: "507f1f77bcf86cd799439021"
 *               content:
 *                 type: string
 *                 example: "This is a great post!"
 *     responses:
 *       201:
 *         description: Comment created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
app.post("/api/comments", authenticateToken, async (req, res) => {
  try {
    const { postId, content } = req.body;

    if (!postId || !content) {
      return res.status(400).json({
        success: false,
        error: "PostId and content are required",
      });
    }

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid postId format",
      });
    }

    // Verify post exists
    const post = await db.collection("posts").findOne({
      _id: new ObjectId(postId),
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    const newComment = {
      content,
      postId: new ObjectId(postId),
      userId: new ObjectId(req.user.userId),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("comments").insertOne(newComment);

    const createdComment = await db.collection("comments").findOne({
      _id: result.insertedId,
    });

    res.status(201).json({
      success: true,
      message: "Comment created successfully",
      data: createdComment,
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
 * /api/comments/{id}:
 *   put:
 *     summary: Update a comment (requires authentication + ownership)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID (ObjectId)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *     responses:
 *       200:
 *         description: Comment updated successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied (not owner)
 *       404:
 *         description: Comment not found
 *       500:
 *         description: Server error
 */
app.put("/api/comments/:id", authenticateToken, async (req, res) => {
  try {
    const commentId = req.params.id;
    const { content } = req.body;

    if (!ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid comment ID format",
      });
    }

    if (!content) {
      return res.status(400).json({
        success: false,
        error: "Content is required",
      });
    }

    const comment = await db.collection("comments").findOne({
      _id: new ObjectId(commentId),
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        error: "Comment not found",
      });
    }

    if (comment.userId.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        error: "Access denied. You can only update your own comments.",
      });
    }

    const result = await db.collection("comments").findOneAndUpdate(
      { _id: new ObjectId(commentId) },
      {
        $set: {
          content,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    res.json({
      success: true,
      message: "Comment updated successfully",
      data: result.value,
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
 * /api/comments/{id}:
 *   delete:
 *     summary: Delete a comment (requires authentication + ownership)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID (ObjectId)
 *     responses:
 *       200:
 *         description: Comment deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied (not owner)
 *       404:
 *         description: Comment not found
 *       500:
 *         description: Server error
 */
app.delete("/api/comments/:id", authenticateToken, async (req, res) => {
  try {
    const commentId = req.params.id;

    if (!ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid comment ID format",
      });
    }

    const comment = await db.collection("comments").findOne({
      _id: new ObjectId(commentId),
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        error: "Comment not found",
      });
    }

    if (comment.userId.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        error: "Access denied. You can only delete your own comments.",
      });
    }

    await db.collection("comments").deleteOne({
      _id: new ObjectId(commentId),
    });

    res.json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ============================================================================
// API REDIRECT
// ============================================================================

/**
 * Redirect /api to Swagger documentation
 */
app.get("/api", (req, res) => {
  res.redirect("/api-docs");
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * @swagger
 * /:
 *   get:
 *     summary: Health check endpoint
 *     description: Returns API status and available endpoints
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: API is running
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "MongoDB Express API is running!"
 *                 endpoints:
 *                   type: object
 */
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MongoDB Express API is running!",
    documentation: "/api-docs",
    endpoints: {
      users: "/api/users",
      posts: "/api/posts",
      comments: "/api/comments",
    },
  });
});

// ============================================================================
// START SERVER
// ============================================================================

async function startServer() {
  await connectToMongoDB();

  app.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(
      `\n📚 Swagger Documentation: http://localhost:${PORT}/api-docs`
    );
    console.log(
      `   Or visit: http://localhost:${PORT}/api (redirects to Swagger)\n`
    );
  });
}

startServer().catch(console.error);
