#!/bin/bash

# Helper script to run the seed script in Docker MongoDB
# Usage: ./seed-docker.sh [container-name]

CONTAINER_NAME=${1:-mongodb}

echo "Running seed script in Docker container: $CONTAINER_NAME"
echo ""

# Check if container exists and is running
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "Error: Container '$CONTAINER_NAME' is not running."
    echo "Start it with: docker start $CONTAINER_NAME"
    echo "Or create it with: docker-compose up -d"
    exit 1
fi

# Run the seed script
docker exec -i $CONTAINER_NAME mongosh < seed.js

if [ $? -eq 0 ]; then
    echo ""
    echo "✓ Seed script completed successfully!"
else
    echo ""
    echo "✗ Seed script failed. Check the error messages above."
    exit 1
fi

