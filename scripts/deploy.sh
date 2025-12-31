#!/bin/bash

# CallApp Production Deployment Script
# Run this on your AWS EC2 instance

set -e

echo "🚀 CallApp Production Deployment"
echo "================================="

# Check for root/sudo
if [ "$EUID" -ne 0 ]; then
    echo "⚠️  This script should be run with sudo for system configurations"
fi

# Update system
echo "📦 Updating system packages..."
apt-get update && apt-get upgrade -y

# Install Docker if not present
if ! command -v docker &> /dev/null; then
    echo "🐳 Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
    usermod -aG docker $USER
    echo "✅ Docker installed"
else
    echo "⏭️  Docker already installed"
fi

# Install Docker Compose if not present
if ! command -v docker-compose &> /dev/null; then
    echo "🐳 Installing Docker Compose..."
    apt-get install -y docker-compose-plugin
    echo "✅ Docker Compose installed"
else
    echo "⏭️  Docker Compose already installed"
fi

# Get public IP
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || curl -s ifconfig.me)
echo "📍 Public IP: $PUBLIC_IP"

# Update .env with public IP
if [ -f .env ]; then
    sed -i "s/your-server-public-ip/$PUBLIC_IP/" .env
    echo "✅ Updated COTURN_IP in .env"
fi

# Update coturn config with public IP
if [ -f coturn/turnserver.conf ]; then
    sed -i "s/# external-ip=YOUR_PUBLIC_IP/external-ip=$PUBLIC_IP/" coturn/turnserver.conf
    echo "✅ Updated external-ip in turnserver.conf"
fi

# Open firewall ports (if ufw is active)
if command -v ufw &> /dev/null && ufw status | grep -q "active"; then
    echo "🔥 Configuring firewall..."
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 3478/tcp
    ufw allow 3478/udp
    ufw allow 5349/tcp
    ufw allow 49152:65535/udp
    echo "✅ Firewall configured"
fi

# Build frontend for production
echo "🏗️  Building frontend for production..."
cd frontend
npm install
npm run build
cd ..

# Start with production profile
echo "🚀 Starting production containers..."
docker-compose --profile production up -d

echo ""
echo "✨ Deployment complete!"
echo ""
echo "🔗 Access your application at:"
echo "   https://$PUBLIC_IP"
echo ""
echo "📋 Don't forget to:"
echo "   1. Configure your domain's DNS to point to $PUBLIC_IP"
echo "   2. Update SSL certificates with Let's Encrypt:"
echo "      certbot certonly --standalone -d your-domain.com"
echo "   3. Update .env with production secrets"
echo "   4. Configure AWS Security Groups to allow required ports"
echo ""

