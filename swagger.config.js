/**
 * Swagger/OpenAPI Configuration
 *
 * This file configures Swagger documentation for the API
 */

const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "MongoDB Express API",
      version: "1.0.0",
      description:
        "A simple REST API built with Express.js and MongoDB. This API provides endpoints to retrieve users, posts, and comments from a MongoDB database.",
      contact: {
        name: "API Support",
      },
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Development server",
      },
      {
        url: "https://your-ngrok-url.ngrok-free.app",
        description: "Public tunnel (when using ngrok/localtunnel)",
      },
    ],
    tags: [
      {
        name: "Authentication",
        description: "User authentication endpoints (register, login)",
      },
      {
        name: "Users",
        description: "User management endpoints",
      },
      {
        name: "Posts",
        description: "Post management endpoints",
      },
      {
        name: "Comments",
        description: "Comment management endpoints",
      },
      {
        name: "Health",
        description: "Health check endpoint",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter JWT token obtained from /api/auth/login",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            _id: {
              type: "string",
              description: "User ID (ObjectId)",
              example: "507f1f77bcf86cd799439011",
            },
            name: {
              type: "string",
              description: "User's full name",
              example: "Alice Johnson",
            },
            email: {
              type: "string",
              format: "email",
              description: "User's email address",
              example: "alice@example.com",
            },
            role: {
              type: "string",
              description: "User role",
              enum: ["admin", "user"],
              example: "admin",
            },
            createdAt: {
              type: "string",
              format: "date-time",
              description: "Account creation timestamp",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
              description: "Last update timestamp",
            },
          },
        },
        Post: {
          type: "object",
          properties: {
            _id: {
              type: "string",
              description: "Post ID (ObjectId)",
              example: "507f1f77bcf86cd799439021",
            },
            title: {
              type: "string",
              description: "Post title",
              example: "Welcome to My App!",
            },
            content: {
              type: "string",
              description: "Post content",
              example: "This is my first post. Welcome everyone!",
            },
            authorId: {
              type: "string",
              description: "Author's user ID (ObjectId)",
              example: "507f1f77bcf86cd799439011",
            },
            likes: {
              type: "number",
              description: "Number of likes",
              example: 5,
            },
            createdAt: {
              type: "string",
              format: "date-time",
              description: "Post creation timestamp",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
              description: "Last update timestamp",
            },
          },
        },
        Comment: {
          type: "object",
          properties: {
            _id: {
              type: "string",
              description: "Comment ID (ObjectId)",
              example: "507f1f77bcf86cd799439031",
            },
            content: {
              type: "string",
              description: "Comment content",
              example: "Great first post!",
            },
            postId: {
              type: "string",
              description: "Post ID (ObjectId)",
              example: "507f1f77bcf86cd799439021",
            },
            userId: {
              type: "string",
              description: "Commenter's user ID (ObjectId)",
              example: "507f1f77bcf86cd799439012",
            },
            createdAt: {
              type: "string",
              format: "date-time",
              description: "Comment creation timestamp",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
              description: "Last update timestamp",
            },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false,
            },
            error: {
              type: "string",
              example: "User not found",
            },
          },
        },
        SuccessResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: true,
            },
            count: {
              type: "number",
              description: "Number of items returned (for list endpoints)",
              example: 3,
            },
            data: {
              type: "object",
              description: "Response data",
            },
          },
        },
      },
    },
  },
  apis: ["./server.js", "./routes/auth.js"], // Path to the API files
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
