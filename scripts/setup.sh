#!/bin/bash

# CallApp Setup Script
# Run this script to set up the development environment

set -e

echo "🚀 CallApp Setup Script"
echo "========================"

# Check for required tools
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo "❌ $1 is required but not installed."
        exit 1
    fi
}

echo "📋 Checking requirements..."
check_command docker
check_command docker-compose
echo "✅ All requirements met"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp env.example .env
    
    # Generate random secrets
    JWT_SECRET=$(openssl rand -hex 32 2>/dev/null || echo "change-me-in-production-$(date +%s)")
    TURN_SECRET=$(openssl rand -hex 32 2>/dev/null || echo "change-me-in-production-$(date +%s)")
    
    # Update secrets in .env
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        sed -i '' "s/your-super-secret-jwt-key-change-in-production/$JWT_SECRET/" .env
        sed -i '' "s/your-turn-secret-key-change-in-production/$TURN_SECRET/" .env
    else
        # Linux
        sed -i "s/your-super-secret-jwt-key-change-in-production/$JWT_SECRET/" .env
        sed -i "s/your-turn-secret-key-change-in-production/$TURN_SECRET/" .env
    fi
    
    echo "✅ .env file created with random secrets"
else
    echo "⏭️  .env file already exists, skipping..."
fi

# Generate self-signed SSL certificates for development
if [ ! -f nginx/ssl/fullchain.pem ]; then
    echo "🔐 Generating self-signed SSL certificates for development..."
    mkdir -p nginx/ssl
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout nginx/ssl/privkey.pem \
        -out nginx/ssl/fullchain.pem \
        -subj "/CN=localhost" 2>/dev/null
    echo "✅ SSL certificates generated"
else
    echo "⏭️  SSL certificates already exist, skipping..."
fi

# Build and start containers
echo "🐳 Building Docker containers..."
docker-compose build

echo ""
echo "✨ Setup complete!"
echo ""
echo "To start the application:"
echo "  docker-compose up -d"
echo ""
echo "Access the application:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:3000"
echo ""
echo "Default test accounts:"
echo "  alice@example.com / password123"
echo "  bob@example.com / password123"
echo ""

