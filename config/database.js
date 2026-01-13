/**
 * Database Configuration
 *
 * Manages MongoDB connection and provides database instance
 */

const { MongoClient } = require("mongodb");

let db = null;
let client = null;

async function connectToMongoDB() {
  if (db) {
    return db;
  }

  const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
  const DB_NAME = process.env.DB_NAME || "myAppDB";

  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db(DB_NAME);
    console.log(`✓ Connected to MongoDB: ${DB_NAME}`);
    return db;
  } catch (error) {
    console.error("✗ MongoDB connection error:", error);
    throw error;
  }
}

function getDb() {
  if (!db) {
    throw new Error("Database not initialized. Call connectToMongoDB() first.");
  }
  return db;
}

module.exports = {
  connectToMongoDB,
  getDb,
};
