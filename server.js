/**
 * Express.js Server with MongoDB
 *
 * This server provides endpoints for authentication and data retrieval:
 * Authentication:
 * - POST /api/auth/register - Register a new user
 * - POST /api/auth/login - Login and get JWT token
 *
 * Data endpoints:
 * - GET /api/users - Get all users
 * - GET /api/users/:id - Get a specific user
 * - GET /api/posts - Get all posts
 * - GET /api/posts/:id - Get a specific post
 * - GET /api/comments - Get all comments
 * - GET /api/comments/:id - Get a specific comment
 * - GET /api/posts/:id/comments - Get all comments for a post
 * - GET /api/users/:id/posts - Get all posts by a user
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger.config");
const { router: authRouter, setDb: setAuthDb } = require("./routes/auth");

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
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// MongoDB connection
let db;

async function connectToMongoDB() {
  try {
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db(DB_NAME);
    console.log(`✓ Connected to MongoDB: ${DB_NAME}`);

    // Set database instance for auth routes
    setAuthDb(db);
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
 *     summary: Get all users
 *     tags: [Users]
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
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
app.get("/api/users", async (req, res) => {
  try {
    const users = await db.collection("users").find({}).toArray();
    res.json({
      success: true,
      count: users.length,
      data: users,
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
 *     summary: Get a specific user by ID
 *     tags: [Users]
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
app.get("/api/users/:id", async (req, res) => {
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

    res.json({
      success: true,
      data: user,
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
 *     summary: Get all posts by a specific user
 *     tags: [Users]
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
 *       500:
 *         description: Server error
 */
app.get("/api/users/:id/posts", async (req, res) => {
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
 *     summary: Get all comments for a specific post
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
 *       500:
 *         description: Server error
 */
app.get("/api/posts/:id/comments", async (req, res) => {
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
 *     summary: Get a post with its author and comments (full details)
 *     description: Returns a post with joined author information and all comments using MongoDB aggregation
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
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
app.get("/api/posts/:id/full", async (req, res) => {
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

// ============================================================================
// COMMENTS ROUTES
// ============================================================================

/**
 * @swagger
 * /api/comments:
 *   get:
 *     summary: Get all comments
 *     tags: [Comments]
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
 *       500:
 *         description: Server error
 */
app.get("/api/comments", async (req, res) => {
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
 *     summary: Get a specific comment by ID
 *     tags: [Comments]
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
 *       404:
 *         description: Comment not found
 *       500:
 *         description: Server error
 */
app.get("/api/comments/:id", async (req, res) => {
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
