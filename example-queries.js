/**
 * Example MongoDB Queries
 * 
 * This file contains example queries you can run in mongosh or MongoDB Compass
 * to explore your data and understand relationships.
 * 
 * Usage:
 *   mongosh "mongodb://localhost:27017/myAppDB" < example-queries.js
 *   OR copy individual queries into MongoDB Compass's query bar
 */

use('myAppDB');

print('\n=== EXAMPLE QUERIES ===\n');

// ============================================================================
// BASIC QUERIES
// ============================================================================

print('1. Find all users:');
db.users.find().pretty();

print('\n2. Find all posts:');
db.posts.find().pretty();

print('\n3. Find all comments:');
db.comments.find().pretty();

// ============================================================================
// FILTERING QUERIES
// ============================================================================

print('\n4. Find user by email:');
db.users.find({ email: 'alice@example.com' }).pretty();

print('\n5. Find all admin users:');
db.users.find({ role: 'admin' }).pretty();

print('\n6. Find posts with more than 10 likes:');
db.posts.find({ likes: { $gt: 10 } }).pretty();

print('\n7. Find comments for a specific post:');
db.comments.find({ 
  postId: ObjectId('507f1f77bcf86cd799439021') 
}).pretty();

// ============================================================================
// SORTING AND LIMITING
// ============================================================================

print('\n8. Find posts sorted by likes (descending):');
db.posts.find().sort({ likes: -1 }).pretty();

print('\n9. Find the 2 most recent posts:');
db.posts.find().sort({ createdAt: -1 }).limit(2).pretty();

// ============================================================================
// COUNTING
// ============================================================================

print('\n10. Count total users:');
print(db.users.countDocuments());

print('\n11. Count comments for a specific post:');
print(db.comments.countDocuments({ 
  postId: ObjectId('507f1f77bcf86cd799439021') 
}));

// ============================================================================
// JOINING DATA (AGGREGATION)
// ============================================================================

print('\n12. Get posts with author information (like a JOIN):');
db.posts.aggregate([
  {
    $lookup: {
      from: 'users',
      localField: 'authorId',
      foreignField: '_id',
      as: 'author'
    }
  },
  {
    $unwind: '$author'  // Convert array to object
  },
  {
    $project: {
      title: 1,
      content: 1,
      likes: 1,
      'author.name': 1,
      'author.email': 1
    }
  }
]).pretty();

print('\n13. Get a post with all its comments and comment authors:');
db.posts.aggregate([
  {
    $match: { _id: ObjectId('507f1f77bcf86cd799439021') }
  },
  {
    $lookup: {
      from: 'users',
      localField: 'authorId',
      foreignField: '_id',
      as: 'author'
    }
  },
  {
    $lookup: {
      from: 'comments',
      localField: '_id',
      foreignField: 'postId',
      as: 'comments'
    }
  },
  {
    $unwind: {
      path: '$comments',
      preserveNullAndEmptyArrays: true
    }
  },
  {
    $lookup: {
      from: 'users',
      localField: 'comments.userId',
      foreignField: '_id',
      as: 'comments.commentAuthor'
    }
  },
  {
    $group: {
      _id: '$_id',
      title: { $first: '$title' },
      content: { $first: '$content' },
      author: { $first: '$author' },
      comments: {
        $push: {
          content: '$comments.content',
          author: { $arrayElemAt: ['$comments.commentAuthor', 0] },
          createdAt: '$comments.createdAt'
        }
      }
    }
  }
]).pretty();

print('\n14. Get all posts by a specific user:');
db.posts.find({ 
  authorId: ObjectId('507f1f77bcf86cd799439011') 
}).pretty();

print('\n15. Get all comments made by a specific user:');
db.comments.find({ 
  userId: ObjectId('507f1f77bcf86cd799439012') 
}).pretty();

print('\n=== End of example queries ===\n');

