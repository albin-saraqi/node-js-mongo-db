/**
 * Post Routes
 *
 * Handles all post-related endpoints
 */

const express = require("express");
const { ObjectId } = require("mongodb");
const { authenticateToken } = require("../middleware/auth");
const { getDb } = require("../config/database");

const router = express.Router();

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
 *       400:
 *         description: Invalid authorId format
 *       500:
 *         description: Server error
 */
router.get("/", async (req, res) => {
  try {
    const db = getDb();
    let query = {};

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
 *     responses:
 *       200:
 *         description: Post details
 *       400:
 *         description: Invalid post ID format
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
router.get("/:id", async (req, res) => {
  try {
    const db = getDb();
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
 *     responses:
 *       200:
 *         description: List of comments for the post
 *       400:
 *         description: Invalid post ID format
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
router.get("/:id/comments", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
 *         description: Post with author and comments
 *       400:
 *         description: Invalid post ID format
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Post not found
 *       500:
 *         description: Server error
 */
router.get("/:id/full", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
 *               content:
 *                 type: string
 *     responses:
 *       201:
 *         description: Post created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
router.post("/", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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

module.exports = router;
