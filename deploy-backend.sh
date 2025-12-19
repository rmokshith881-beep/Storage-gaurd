#!/bin/bash
# AgriHub Backend Quick Deploy Script
# Run this on your backend server (13.204.131.75)

set -e  # Exit on error

echo "🚀 AgriHub Backend Deployment Script"
echo "===================================="

# Color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if running as root (needed for Nginx/SSL)
if [[ $EUID -ne 0 ]]; then
   echo -e "${YELLOW}⚠️  This script should be run as root for SSL setup${NC}"
   echo "Run: sudo bash deploy-backend.sh"
   exit 1
fi

# Function to print status
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Step 1: Update system
echo ""
echo "📦 Step 1: Updating system packages..."
apt update && apt upgrade -y
print_status "System updated"

# Step 2: Install Docker (if not installed)
echo ""
echo "🐳 Step 2: Checking Docker installation..."
if ! command -v docker &> /dev/null; then
    echo "Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    systemctl enable docker
    systemctl start docker
    print_status "Docker installed"
else
    print_status "Docker already installed"
fi

# Step 3: Install Docker Compose (if not installed)
echo ""
echo "🔧 Step 3: Checking Docker Compose..."
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "Installing Docker Compose..."
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    print_status "Docker Compose installed"
else
    print_status "Docker Compose already installed"
fi

# Step 4: Install Nginx
echo ""
echo "🌐 Step 4: Installing Nginx..."
apt install nginx -y
systemctl enable nginx
print_status "Nginx installed"

# Step 5: Install Certbot for SSL
echo ""
echo "🔒 Step 5: Installing Certbot (SSL certificates)..."
apt install certbot python3-certbot-nginx -y
print_status "Certbot installed"

# Step 6: Pull latest code and rebuild
echo ""
echo "📥 Step 6: Rebuilding backend container..."
cd /path/to/agrihub/agri_backend  # UPDATE THIS PATH
docker compose down
docker compose build --no-cache agrihub-backend
print_status "Backend container rebuilt"

# Step 7: Configure Nginx
echo ""
echo "⚙️  Step 7: Configuring Nginx..."
read -p "Enter your API domain (e.g., api.agrihublife.ai): " API_DOMAIN

cat > /etc/nginx/sites-available/agrihub-backend <<EOF
# HTTP to HTTPS redirect
server {
    listen 80;
    server_name ${API_DOMAIN};
    return 301 https://\$server_name\$request_uri;
}

# HTTPS server
server {
    listen 443 ssl http2;
    server_name ${API_DOMAIN};

    ssl_certificate /etc/letsencrypt/live/${API_DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${API_DOMAIN}/privkey.pem;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    access_log /var/log/nginx/agrihub-api-access.log;
    error_log /var/log/nginx/agrihub-api-error.log;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
    }

    location /ws {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
    }
}
EOF

ln -sf /etc/nginx/sites-available/agrihub-backend /etc/nginx/sites-enabled/
print_status "Nginx configured"

# Step 8: Get SSL certificate
echo ""
echo "🔐 Step 8: Getting SSL certificate..."
print_warning "Make sure DNS for ${API_DOMAIN} points to this server!"
read -p "Press Enter when DNS is ready, or Ctrl+C to skip SSL setup..."

if certbot --nginx -d ${API_DOMAIN} --non-interactive --agree-tos --email admin@agrihublife.ai; then
    print_status "SSL certificate obtained"
else
    print_error "SSL certificate failed. You can run manually: sudo certbot --nginx -d ${API_DOMAIN}"
fi

# Step 9: Test Nginx and reload
echo ""
echo "✅ Step 9: Testing and reloading Nginx..."
nginx -t
systemctl reload nginx
print_status "Nginx reloaded"

# Step 10: Start backend
echo ""
echo "🚀 Step 10: Starting backend..."
docker compose up -d
print_status "Backend started"

# Step 11: Test backend
echo ""
echo "🧪 Step 11: Testing backend..."
sleep 5
if curl -s http://localhost:8000/docs > /dev/null; then
    print_status "Backend is responding"
else
    print_warning "Backend might not be ready yet. Check logs: docker compose logs -f"
fi

# Final status
echo ""
echo "=================================="
echo -e "${GREEN}🎉 Deployment Complete!${NC}"
echo "=================================="
echo ""
echo "📋 Next Steps:"
echo "1. Check backend logs: docker compose logs -f agrihub-backend"
echo "2. Test API: https://${API_DOMAIN}/docs"
echo "3. Update frontend .env.production with: NEXT_PUBLIC_API_BASE_URL=https://${API_DOMAIN}"
echo "4. Rebuild and redeploy frontend"
echo ""
echo "📝 Useful commands:"
echo "  - View logs: docker compose logs -f"
echo "  - Restart: docker compose restart"
echo "  - Stop: docker compose down"
echo "  - SSL renewal test: certbot renew --dry-run"
echo ""
