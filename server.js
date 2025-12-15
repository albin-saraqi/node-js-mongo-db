/**
 * Express.js Server with MongoDB
 *
 * Main server file - sets up Express app, middleware, and routes
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger.config");
const { connectToMongoDB } = require("./config/database");

// Route imports
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const postRoutes = require("./routes/posts");
const commentRoutes = require("./routes/comments");

const app = express();
const PORT = process.env.PORT || 3000;

// JWT Secret validation
if (!process.env.JWT_SECRET) {
  console.error("✗ JWT_SECRET environment variable is required");
  console.error("  Please set JWT_SECRET in your .env file");
  console.error("  Example: JWT_SECRET=your-secret-key-here");
  process.exit(1);
}

// Middleware
app.use(cors());
app.use(express.json());

// Swagger Documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "MongoDB Express API Documentation",
    swaggerOptions: {
      persistAuthorization: true,
    },
  })
);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);

// API Redirect
app.get("/api", (req, res) => {
  res.redirect("/api-docs");
});

// Health Check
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
      auth: "/api/auth",
      users: "/api/users",
      posts: "/api/posts",
      comments: "/api/comments",
    },
  });
});

// Start Server
async function startServer() {
  try {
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
  } catch (error) {
    console.error("✗ Failed to start server:", error);
    process.exit(1);
  }
}

startServer().catch(console.error);
