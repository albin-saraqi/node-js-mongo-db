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

```bash
mongosh "mongodb://localhost:27017" < seed.js
```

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

### Users

- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `GET /api/users/:id/posts` - Get posts by user

### Posts

- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get post by ID
- `GET /api/posts/:id/comments` - Get comments for a post
- `GET /api/posts/:id/full` - Get post with author and comments

### Comments

- `GET /api/comments` - Get all comments
- `GET /api/comments/:id` - Get comment by ID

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
