/**
 * Comment Routes
 *
 * Handles all comment-related endpoints
 */

const express = require("express");
const { ObjectId } = require("mongodb");
const { authenticateToken } = require("../middleware/auth");
const { getDb } = require("../config/database");

const router = express.Router();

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
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         description: Filter comments by user ID (ObjectId)
 *     responses:
 *       200:
 *         description: List of comments
 *       400:
 *         description: Invalid query parameter format
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
 *     responses:
 *       200:
 *         description: Comment details
 *       400:
 *         description: Invalid comment ID format
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Comment not found
 *       500:
 *         description: Server error
 */
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
 *               content:
 *                 type: string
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
router.post("/", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const db = getDb();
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

module.exports = router;
