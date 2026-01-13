# MongoDB Express API

A simple REST API built with Express.js and MongoDB, featuring Swagger documentation.

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory (or copy from `.env.example` if available):

```bash
PORT=3000
MONGODB_URI=mongodb://localhost:27017
DB_NAME=myAppDB
JWT_SECRET=your-secret-key-here
```

**Important**: Generate a strong random secret for `JWT_SECRET` in production:

```bash
openssl rand -base64 32
```

### 3. Seed the Database

**Option 1: Using Node.js (Recommended - includes password hashing):**

```bash
npm run seed
```

**Option 2: Using MongoDB shell (legacy - no passwords):**

```bash
mongosh "mongodb://localhost:27017" < seed.js
```

**Test Credentials (after seeding with Node.js):**

- Admin: `alice@example.com` / `securePassword123`
- User: `bob@example.com` / `password123`
- User: `charlie@example.com` / `password123`

### 4. Start the Server

```bash
npm start
```

### 5. Access the API

- **Swagger Documentation**: http://localhost:3000/api-docs
- **API Base**: http://localhost:3000/api (redirects to Swagger)

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
  - Body: `{ "name": "John Doe", "email": "john@example.com", "password": "securePassword123" }`
  - Returns: User data (without password)
- `POST /api/auth/login` - Login and get JWT token
  - Body: `{ "email": "john@example.com", "password": "securePassword123" }`
  - Returns: JWT token and user data
  - Use the token in subsequent requests: `Authorization: Bearer <token>`
- `POST /api/auth/forgot-password` - Request password reset token
  - Body: `{ "email": "john@example.com" }`
  - Returns: Reset token (use this token with reset-password endpoint)
  - Token expires in 1 hour
- `POST /api/auth/reset-password` - Reset password using reset token
  - Body: `{ "resetToken": "token-from-forgot-password", "newPassword": "newSecurePassword123" }`
  - Returns: Success message
  - Note: Token must be valid and not expired

### Users (Protected - requires authentication)

- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `GET /api/users/:id/posts` - Get posts by user
- `PUT /api/users/:id/role` - Update user role (admin only)
  - Body: `{ "role": "admin" }` or `{ "role": "user" }`
  - Requires: Admin authentication
- `DELETE /api/users/:id` - Delete a user (admin only)
  - Requires: Admin authentication

### Posts

**Public endpoints (no authentication required):**

- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get post by ID

**Protected endpoints (require authentication):**

- `GET /api/posts/:id/comments` - Get comments for a post
- `GET /api/posts/:id/full` - Get post with author and comments
- `POST /api/posts` - Create a new post
  - Body: `{ "title": "Post Title", "content": "Post content" }`
  - Requires: Authentication token
- `PUT /api/posts/:id` - Update a post
  - Body: `{ "title": "Updated Title", "content": "Updated content" }`
  - Requires: Authentication token + ownership
- `DELETE /api/posts/:id` - Delete a post
  - Requires: Authentication token + ownership

### Comments (Protected - requires authentication)

- `GET /api/comments` - Get all comments
- `GET /api/comments/:id` - Get comment by ID
- `POST /api/comments` - Create a new comment
  - Body: `{ "postId": "post-id", "content": "Comment content" }`
  - Requires: Authentication token
- `PUT /api/comments/:id` - Update a comment
  - Body: `{ "content": "Updated comment" }`
  - Requires: Authentication token + ownership
- `DELETE /api/comments/:id` - Delete a comment
  - Requires: Authentication token + ownership

## Database

- **Database**: `myAppDB`
- **Collections**: `users`, `posts`, `comments`

## Scripts

- `npm start` - Start the server
- `npm run dev` - Start with auto-reload (nodemon)
- `./seed-docker.sh` - Run seed script in Docker

## Authentication

This API uses JWT (JSON Web Tokens) for authentication. After registering or logging in, you'll receive a JWT token that should be included in the `Authorization` header for protected routes:

```
Authorization: Bearer <your-jwt-token>
```

Tokens expire after 7 days. Passwords are hashed using bcrypt before storage.

## Tech Stack

- Express.js
- MongoDB
- JWT (jsonwebtoken) - Authentication
- bcryptjs - Password hashing
- Swagger/OpenAPI
- Docker (optional)
