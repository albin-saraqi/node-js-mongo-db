/**
 * MongoDB Seed Script (Node.js)
 *
 * This script creates sample data with proper password hashing for authentication.
 *
 * How to run:
 * 1. Make sure MongoDB is running (in Docker or locally)
 * 2. Run: node seed-node.js
 */

require("dotenv").config();
const { MongoClient, ObjectId } = require("mongodb");
const bcrypt = require("bcryptjs");

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
const DB_NAME = process.env.DB_NAME || "myAppDB";

async function seedDatabase() {
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    console.log("✓ Connected to MongoDB");

    const db = client.db(DB_NAME);

    // Clear existing collections
    console.log("\nClearing existing collections...");
    await db.collection("users").deleteMany({});
    await db.collection("posts").deleteMany({});
    await db.collection("comments").deleteMany({});
    console.log("✓ Collections cleared");

    // Hash passwords
    const saltRounds = 10;
    const alicePassword = await bcrypt.hash("securePassword123", saltRounds);
    const bobPassword = await bcrypt.hash("password123", saltRounds);
    const charliePassword = await bcrypt.hash("password123", saltRounds);

    // ============================================================================
    // 1. USERS COLLECTION
    // ============================================================================
    console.log("\nInserting users...");

    const users = [
      {
        _id: new ObjectId("507f1f77bcf86cd799439011"),
        name: "Alice Johnson",
        email: "alice@example.com",
        password: alicePassword,
        role: "admin",
        createdAt: new Date("2024-01-15T10:00:00Z"),
        updatedAt: new Date("2024-01-15T10:00:00Z"),
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439012"),
        name: "Bob Smith",
        email: "bob@example.com",
        password: bobPassword,
        role: "user",
        createdAt: new Date("2024-01-16T11:30:00Z"),
        updatedAt: new Date("2024-01-16T11:30:00Z"),
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439013"),
        name: "Charlie Brown",
        email: "charlie@example.com",
        password: charliePassword,
        role: "user",
        createdAt: new Date("2024-01-17T14:20:00Z"),
        updatedAt: new Date("2024-01-17T14:20:00Z"),
      },
    ];

    const userResult = await db.collection("users").insertMany(users);
    console.log(`✓ Inserted ${userResult.insertedCount} users`);

    // ============================================================================
    // 2. POSTS COLLECTION
    // ============================================================================
    console.log("\nInserting posts...");

    const posts = [
      {
        _id: new ObjectId("507f1f77bcf86cd799439021"),
        title: "Welcome to My App!",
        content: "This is my first post. Welcome everyone!",
        authorId: new ObjectId("507f1f77bcf86cd799439011"), // References Alice
        createdAt: new Date("2024-01-20T09:00:00Z"),
        updatedAt: new Date("2024-01-20T09:00:00Z"),
        likes: 5,
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439022"),
        title: "Getting Started with MongoDB",
        content:
          "MongoDB is a NoSQL database that stores data in flexible, JSON-like documents.",
        authorId: new ObjectId("507f1f77bcf86cd799439012"), // References Bob
        createdAt: new Date("2024-01-21T10:15:00Z"),
        updatedAt: new Date("2024-01-21T10:15:00Z"),
        likes: 12,
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439023"),
        title: "Tips for Beginners",
        content:
          "Here are some tips for MongoDB beginners: use indexes, understand ObjectIds, and design your schema carefully.",
        authorId: new ObjectId("507f1f77bcf86cd799439011"), // References Alice
        createdAt: new Date("2024-01-22T15:30:00Z"),
        updatedAt: new Date("2024-01-22T15:30:00Z"),
        likes: 8,
      },
    ];

    const postResult = await db.collection("posts").insertMany(posts);
    console.log(`✓ Inserted ${postResult.insertedCount} posts`);

    // ============================================================================
    // 3. COMMENTS COLLECTION
    // ============================================================================
    console.log("\nInserting comments...");

    const comments = [
      {
        _id: new ObjectId("507f1f77bcf86cd799439031"),
        content: "Great first post!",
        postId: new ObjectId("507f1f77bcf86cd799439021"), // References "Welcome to My App!" post
        userId: new ObjectId("507f1f77bcf86cd799439012"), // References Bob
        createdAt: new Date("2024-01-20T10:00:00Z"),
        updatedAt: new Date("2024-01-20T10:00:00Z"),
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439032"),
        content: "Thanks for sharing!",
        postId: new ObjectId("507f1f77bcf86cd799439021"), // References "Welcome to My App!" post
        userId: new ObjectId("507f1f77bcf86cd799439013"), // References Charlie
        createdAt: new Date("2024-01-20T11:30:00Z"),
        updatedAt: new Date("2024-01-20T11:30:00Z"),
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439033"),
        content: "Very helpful tutorial!",
        postId: new ObjectId("507f1f77bcf86cd799439022"), // References "Getting Started with MongoDB" post
        userId: new ObjectId("507f1f77bcf86cd799439011"), // References Alice
        createdAt: new Date("2024-01-21T12:00:00Z"),
        updatedAt: new Date("2024-01-21T12:00:00Z"),
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439034"),
        content: "I learned a lot from this!",
        postId: new ObjectId("507f1f77bcf86cd799439022"), // References "Getting Started with MongoDB" post
        userId: new ObjectId("507f1f77bcf86cd799439013"), // References Charlie
        createdAt: new Date("2024-01-21T13:15:00Z"),
        updatedAt: new Date("2024-01-21T13:15:00Z"),
      },
      {
        _id: new ObjectId("507f1f77bcf86cd799439035"),
        content: "These tips are gold!",
        postId: new ObjectId("507f1f77bcf86cd799439023"), // References "Tips for Beginners" post
        userId: new ObjectId("507f1f77bcf86cd799439012"), // References Bob
        createdAt: new Date("2024-01-22T16:00:00Z"),
        updatedAt: new Date("2024-01-22T16:00:00Z"),
      },
    ];

    const commentResult = await db.collection("comments").insertMany(comments);
    console.log(`✓ Inserted ${commentResult.insertedCount} comments`);

    // ============================================================================
    // VERIFICATION
    // ============================================================================
    console.log("\n=== Verification ===");
    const userCount = await db.collection("users").countDocuments();
    const postCount = await db.collection("posts").countDocuments();
    const commentCount = await db.collection("comments").countDocuments();

    console.log(`Users collection: ${userCount} documents`);
    console.log(`Posts collection: ${postCount} documents`);
    console.log(`Comments collection: ${commentCount} documents`);

    console.log("\n✓ Seed script completed successfully!");
    console.log("\n📝 Test Credentials:");
    console.log("  Admin:");
    console.log("    Email: alice@example.com");
    console.log("    Password: securePassword123");
    console.log("\n  Users:");
    console.log("    Email: bob@example.com");
    console.log("    Password: password123");
    console.log("    Email: charlie@example.com");
    console.log("    Password: password123");
  } catch (error) {
    console.error("✗ Error seeding database:", error);
    process.exit(1);
  } finally {
    await client.close();
    console.log("\n✓ Database connection closed");
  }
}

seedDatabase();

