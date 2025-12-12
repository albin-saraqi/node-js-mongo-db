/**
 * MongoDB Seed Script
 * 
 * This script creates sample data for a simple app with Users, Posts, and Comments.
 * 
 * How to run:
 * 1. Make sure MongoDB is running (in Docker or locally)
 * 2. Run: mongosh < seed.js
 *    OR: mongosh "mongodb://localhost:27017" < seed.js
 *    OR: mongosh "mongodb://localhost:27017/myAppDB" < seed.js
 */

// Connect to MongoDB and use the database
// If the database doesn't exist, MongoDB will create it automatically
use('myAppDB');

// Clear existing collections (optional - comment out if you want to keep existing data)
db.users.drop();
db.posts.drop();
db.comments.drop();

print('Creating collections and inserting sample data...\n');

// ============================================================================
// 1. USERS COLLECTION
// ============================================================================
// Users represent people who can create posts and comments
print('Inserting users...');

const users = [
  {
    _id: ObjectId('507f1f77bcf86cd799439011'),
    name: 'Alice Johnson',
    email: 'alice@example.com',
    role: 'admin',
    createdAt: new Date('2024-01-15T10:00:00Z'),
    updatedAt: new Date('2024-01-15T10:00:00Z')
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439012'),
    name: 'Bob Smith',
    email: 'bob@example.com',
    role: 'user',
    createdAt: new Date('2024-01-16T11:30:00Z'),
    updatedAt: new Date('2024-01-16T11:30:00Z')
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439013'),
    name: 'Charlie Brown',
    email: 'charlie@example.com',
    role: 'user',
    createdAt: new Date('2024-01-17T14:20:00Z'),
    updatedAt: new Date('2024-01-17T14:20:00Z')
  }
];

const userResult = db.users.insertMany(users);
print(`✓ Inserted ${userResult.insertedIds.length} users`);

// ============================================================================
// 2. POSTS COLLECTION
// ============================================================================
// Posts are created by users (referenced by userId)
print('Inserting posts...');

const posts = [
  {
    _id: ObjectId('507f1f77bcf86cd799439021'),
    title: 'Welcome to My App!',
    content: 'This is my first post. Welcome everyone!',
    authorId: ObjectId('507f1f77bcf86cd799439011'), // References Alice
    createdAt: new Date('2024-01-20T09:00:00Z'),
    updatedAt: new Date('2024-01-20T09:00:00Z'),
    likes: 5
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439022'),
    title: 'Getting Started with MongoDB',
    content: 'MongoDB is a NoSQL database that stores data in flexible, JSON-like documents.',
    authorId: ObjectId('507f1f77bcf86cd799439012'), // References Bob
    createdAt: new Date('2024-01-21T10:15:00Z'),
    updatedAt: new Date('2024-01-21T10:15:00Z'),
    likes: 12
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439023'),
    title: 'Tips for Beginners',
    content: 'Here are some tips for MongoDB beginners: use indexes, understand ObjectIds, and design your schema carefully.',
    authorId: ObjectId('507f1f77bcf86cd799439011'), // References Alice
    createdAt: new Date('2024-01-22T15:30:00Z'),
    updatedAt: new Date('2024-01-22T15:30:00Z'),
    likes: 8
  }
];

const postResult = db.posts.insertMany(posts);
print(`✓ Inserted ${postResult.insertedIds.length} posts`);

// ============================================================================
// 3. COMMENTS COLLECTION
// ============================================================================
// Comments belong to posts (referenced by postId) and are made by users (referenced by userId)
print('Inserting comments...');

const comments = [
  {
    _id: ObjectId('507f1f77bcf86cd799439031'),
    content: 'Great first post!',
    postId: ObjectId('507f1f77bcf86cd799439021'), // References "Welcome to My App!" post
    userId: ObjectId('507f1f77bcf86cd799439012'), // References Bob
    createdAt: new Date('2024-01-20T10:00:00Z'),
    updatedAt: new Date('2024-01-20T10:00:00Z')
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439032'),
    content: 'Thanks for sharing!',
    postId: ObjectId('507f1f77bcf86cd799439021'), // References "Welcome to My App!" post
    userId: ObjectId('507f1f77bcf86cd799439013'), // References Charlie
    createdAt: new Date('2024-01-20T11:30:00Z'),
    updatedAt: new Date('2024-01-20T11:30:00Z')
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439033'),
    content: 'Very helpful tutorial!',
    postId: ObjectId('507f1f77bcf86cd799439022'), // References "Getting Started with MongoDB" post
    userId: ObjectId('507f1f77bcf86cd799439011'), // References Alice
    createdAt: new Date('2024-01-21T12:00:00Z'),
    updatedAt: new Date('2024-01-21T12:00:00Z')
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439034'),
    content: 'I learned a lot from this!',
    postId: ObjectId('507f1f77bcf86cd799439022'), // References "Getting Started with MongoDB" post
    userId: ObjectId('507f1f77bcf86cd799439013'), // References Charlie
    createdAt: new Date('2024-01-21T13:15:00Z'),
    updatedAt: new Date('2024-01-21T13:15:00Z')
  },
  {
    _id: ObjectId('507f1f77bcf86cd799439035'),
    content: 'These tips are gold!',
    postId: ObjectId('507f1f77bcf86cd799439023'), // References "Tips for Beginners" post
    userId: ObjectId('507f1f77bcf86cd799439012'), // References Bob
    createdAt: new Date('2024-01-22T16:00:00Z'),
    updatedAt: new Date('2024-01-22T16:00:00Z')
  }
];

const commentResult = db.comments.insertMany(comments);
print(`✓ Inserted ${commentResult.insertedIds.length} comments`);

// ============================================================================
// VERIFICATION
// ============================================================================
print('\n=== Verification ===');
print(`Users collection: ${db.users.countDocuments()} documents`);
print(`Posts collection: ${db.posts.countDocuments()} documents`);
print(`Comments collection: ${db.comments.countDocuments()} documents`);

print('\n✓ Seed script completed successfully!');
print('\nYou can now view the data in MongoDB Compass:');
print('  Connection: mongodb://localhost:27017');
print('  Database: myAppDB');

