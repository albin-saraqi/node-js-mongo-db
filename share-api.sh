#!/bin/bash

# Helper script to share your API with others
# This script helps you create a public URL for your local API

echo "🚀 API Sharing Helper"
echo "======================"
echo ""

# Check if server is running
if ! curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo "❌ Error: Server is not running on port 3000"
    echo "   Please start your server first: npm start"
    exit 1
fi

echo "✓ Server is running on http://localhost:3000"
echo ""

# Check which tunneling tools are available
HAS_NGROK=false
HAS_LOCALTUNNEL=false
HAS_CLOUDFLARE=false

if command -v ngrok &> /dev/null; then
    HAS_NGROK=true
fi

if command -v lt &> /dev/null; then
    HAS_LOCALTUNNEL=true
fi

if command -v cloudflared &> /dev/null; then
    HAS_CLOUDFLARE=true
fi

# Show available options
echo "Available tunneling options:"
if [ "$HAS_LOCALTUNNEL" = true ]; then
    echo "  [1] localtunnel (Recommended - No signup!)"
fi
if [ "$HAS_NGROK" = true ]; then
    echo "  [2] ngrok (Requires free account)"
fi
if [ "$HAS_CLOUDFLARE" = true ]; then
    echo "  [3] Cloudflare Tunnel (Free, no signup)"
fi

if [ "$HAS_NGROK" = false ] && [ "$HAS_LOCALTUNNEL" = false ] && [ "$HAS_CLOUDFLARE" = false ]; then
    echo ""
    echo "❌ No tunneling tools found!"
    echo ""
    echo "Recommended: Install localtunnel (easiest, no signup):"
    echo "  npm install -g localtunnel"
    echo ""
    echo "Other options:"
    echo "  ngrok:        brew install ngrok (requires free account)"
    echo "  cloudflared:  brew install cloudflared"
    echo ""
    echo "See SHARE_API.md for detailed instructions."
    exit 1
fi

echo ""
read -p "Choose an option (1-3): " choice

case $choice in
    1)
        if [ "$HAS_LOCALTUNNEL" = true ]; then
            echo ""
            echo "Starting localtunnel..."
            echo "Your public URL will appear below:"
            echo ""
            lt --port 3000
        else
            echo "localtunnel is not installed. Install it with: npm install -g localtunnel"
        fi
        ;;
    2)
        if [ "$HAS_NGROK" = true ]; then
            echo ""
            echo "Starting ngrok tunnel..."
            echo "Note: ngrok requires authentication. If you see an error, run:"
            echo "  ngrok config add-authtoken YOUR_TOKEN"
            echo "Get your token from: https://dashboard.ngrok.com/get-started/your-authtoken"
            echo ""
            echo "Your public URL will appear below:"
            echo ""
            ngrok http 3000
        else
            echo "ngrok is not installed. Install it with: brew install ngrok"
        fi
        ;;
    3)
        if [ "$HAS_CLOUDFLARE" = true ]; then
            echo ""
            echo "Starting Cloudflare tunnel..."
            echo "Your public URL will appear below:"
            echo ""
            cloudflared tunnel --url http://localhost:3000
        else
            echo "cloudflared is not installed. Install it with: brew install cloudflared"
        fi
        ;;
    *)
        echo "Invalid option. Please run the script again."
        exit 1
        ;;
esac

