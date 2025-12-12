# MongoDB Express API

A simple REST API built with Express.js and MongoDB, featuring Swagger documentation.

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Seed the Database

```bash
mongosh "mongodb://localhost:27017" < seed.js
```

### 3. Start the Server

```bash
npm start
```

### 4. Access the API

- **Swagger Documentation**: http://localhost:3000/api-docs
- **API Base**: http://localhost:3000/api (redirects to Swagger)

## API Endpoints

- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `GET /api/users/:id/posts` - Get posts by user
- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get post by ID
- `GET /api/posts/:id/comments` - Get comments for a post
- `GET /api/posts/:id/full` - Get post with author and comments
- `GET /api/comments` - Get all comments
- `GET /api/comments/:id` - Get comment by ID

## Database

- **Database**: `myAppDB`
- **Collections**: `users`, `posts`, `comments`

## Sharing Your API

Use localtunnel (no signup required):

```bash
npm install -g localtunnel
lt --port 3000
```

Then share the URL it provides (e.g., `https://random-name.loca.lt/api-docs`)

## Scripts

- `npm start` - Start the server
- `npm run dev` - Start with auto-reload (nodemon)
- `./seed-docker.sh` - Run seed script in Docker
- `./share-api.sh` - Helper script to share your API

## Tech Stack

- Express.js
- MongoDB
- Swagger/OpenAPI
- Docker (optional)
