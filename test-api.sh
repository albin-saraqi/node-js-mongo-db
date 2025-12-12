#!/bin/bash

# Simple script to test the API endpoints
# Make sure the server is running first: npm start

BASE_URL="http://localhost:3000"

echo "Testing Express.js API Endpoints..."
echo "======================================"
echo ""

echo "1. Health Check:"
curl -s "$BASE_URL/" | python3 -m json.tool || curl -s "$BASE_URL/"
echo ""
echo ""

echo "2. Get All Users:"
curl -s "$BASE_URL/api/users" | python3 -m json.tool || curl -s "$BASE_URL/api/users"
echo ""
echo ""

echo "3. Get User by ID:"
curl -s "$BASE_URL/api/users/507f1f77bcf86cd799439011" | python3 -m json.tool || curl -s "$BASE_URL/api/users/507f1f77bcf86cd799439011"
echo ""
echo ""

echo "4. Get All Posts:"
curl -s "$BASE_URL/api/posts" | python3 -m json.tool || curl -s "$BASE_URL/api/posts"
echo ""
echo ""

echo "5. Get Post by ID:"
curl -s "$BASE_URL/api/posts/507f1f77bcf86cd799439021" | python3 -m json.tool || curl -s "$BASE_URL/api/posts/507f1f77bcf86cd799439021"
echo ""
echo ""

echo "6. Get Post with Full Details (author + comments):"
curl -s "$BASE_URL/api/posts/507f1f77bcf86cd799439021/full" | python3 -m json.tool || curl -s "$BASE_URL/api/posts/507f1f77bcf86cd799439021/full"
echo ""
echo ""

echo "7. Get Comments for a Post:"
curl -s "$BASE_URL/api/posts/507f1f77bcf86cd799439021/comments" | python3 -m json.tool || curl -s "$BASE_URL/api/posts/507f1f77bcf86cd799439021/comments"
echo ""
echo ""

echo "8. Get All Comments:"
curl -s "$BASE_URL/api/comments" | python3 -m json.tool || curl -s "$BASE_URL/api/comments"
echo ""
echo ""

echo "======================================"
echo "Testing complete!"

