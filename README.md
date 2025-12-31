# WebRTC Video Calling App

A self-hosted WebRTC video calling application with React frontend, Node.js backend, MySQL database, and Coturn STUN/TURN server.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐
│  React Web App  │     │  Flutter Mobile │
│     (Vite)      │     │  (iOS/Android)  │
└────────┬────────┘     └────────┬────────┘
         │                       │
         │ WebRTC Media (P2P or via Coturn)
         │◄─────────────────────►│
         │                       │
         │ Signaling (Socket.IO) │
         └───────────┬───────────┘
                     │
                     ▼
┌──────────────────────────────────────────┐
│              AWS EC2 Instance            │
│  ┌─────────────────┐  ┌───────────────┐  │
│  │      Nginx      │  │    Coturn     │  │
│  │  (Reverse Proxy)│  │  (STUN/TURN)  │  │
│  └────────┬────────┘  └───────────────┘  │
│           │                              │
│           ▼                              │
│  ┌─────────────────────────────────────┐ │
│  │        Node.js Backend              │ │
│  │  ┌──────────────┐ ┌──────────────┐  │ │
│  │  │ Express API  │ │  Socket.IO   │  │ │
│  │  │  (JWT Auth)  │ │  (Signaling) │  │ │
│  │  └──────────────┘ └──────────────┘  │ │
│  └──────────────┬──────────────────────┘ │
│                 │                        │
│                 ▼                        │
│  ┌─────────────────────────────────────┐ │
│  │         MySQL Database              │ │
│  │   (Users, Contacts, Call History)   │ │
│  └─────────────────────────────────────┘ │
└──────────────────────────────────────────┘
```

## Features

- **User Authentication**: JWT-based secure authentication
- **Contact Management**: Add, remove, and manage contacts
- **Video Calling**: 1-on-1 WebRTC video calls
- **Call History**: Track all incoming/outgoing calls
- **NAT Traversal**: Self-hosted STUN/TURN via Coturn
- **Responsive UI**: Beautiful, modern React interface

## Quick Start (Development)

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local development)

### 1. Clone and Setup

```bash
# Clone the repository
cd call-app

# Copy environment file
cp env.example .env

# Edit .env with your settings
# Important: Update COTURN_IP with your public IP
```

### 2. Start with Docker Compose

```bash
# Start all services (MySQL, Backend, Frontend, Coturn)
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### 3. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **MySQL**: localhost:3306

### Default Test Users (After Seeding)

| Email | Password |
|-------|----------|
| alice@example.com | password123 |
| bob@example.com | password123 |
| charlie@example.com | password123 |

## Production Deployment (AWS EC2)

### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install docker-compose-plugin

# Clone your app
git clone <your-repo> /opt/call-app
cd /opt/call-app
```

### 2. Configure Environment

```bash
cp env.example .env
nano .env

# Update these values:
# - COTURN_IP=<your-ec2-public-ip>
# - JWT_SECRET=<strong-random-string>
# - TURN_SECRET=<strong-random-string>
# - VITE_API_URL=https://your-domain.com/api
# - VITE_WS_URL=wss://your-domain.com
```

### 3. Build Frontend for Production

```bash
cd frontend
npm install
npm run build
cd ..
```

### 4. Start with Production Profile

```bash
docker-compose --profile production up -d
```

### 5. AWS Security Group Rules

Open these ports:
- **TCP 80**: HTTP (redirects to HTTPS)
- **TCP 443**: HTTPS
- **TCP 3478**: TURN/STUN signaling
- **UDP 3478**: TURN/STUN signaling
- **UDP 49152-65535**: Media relay (can narrow in turnserver.conf)

## Project Structure

```
call-app/
├── docker-compose.yml      # Docker orchestration
├── env.example             # Environment template
├── README.md               # This file
│
├── backend/                # Node.js Backend
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── index.js        # Entry point
│       ├── config/         # Database config
│       ├── models/         # Sequelize models
│       ├── routes/         # API routes
│       ├── middleware/     # Auth middleware
│       ├── socket/         # Socket.IO signaling
│       └── seeders/        # Database seeders
│
├── frontend/               # React Frontend
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── components/     # UI components
│       ├── pages/          # Page components
│       ├── context/        # React context
│       ├── hooks/          # Custom hooks
│       └── services/       # API services
│
├── nginx/                  # Nginx Config
│   ├── Dockerfile
│   ├── nginx.conf
│   └── ssl/               # SSL certificates
│
├── coturn/                 # Coturn Config
│   └── turnserver.conf
│
└── mysql/                  # MySQL Init
    └── init/
        └── 01-schema.sql
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT
- `GET /api/auth/me` - Get current user

### Contacts
- `GET /api/contacts` - Get all contacts
- `POST /api/contacts` - Add contact
- `DELETE /api/contacts/:id` - Remove contact

### Calls
- `GET /api/calls` - Get call history
- `POST /api/calls` - Log a call

### ICE Servers
- `GET /api/ice-servers` - Get TURN credentials

## Socket.IO Events

### Client → Server
- `join` - Join with user ID
- `call:initiate` - Start a call
- `call:offer` - Send SDP offer
- `call:answer` - Send SDP answer
- `call:ice-candidate` - Send ICE candidate
- `call:end` - End call

### Server → Client
- `call:incoming` - Incoming call notification
- `call:offer` - Receive SDP offer
- `call:answer` - Receive SDP answer
- `call:ice-candidate` - Receive ICE candidate
- `call:ended` - Call ended notification
- `user:status` - User online/offline status

## Troubleshooting

### WebRTC Connection Issues

1. **Check Coturn is running**:
   ```bash
   docker logs callapp-coturn
   ```

2. **Verify ports are open**:
   ```bash
   nc -zv your-server-ip 3478
   ```

3. **Test TURN credentials**:
   Use [Trickle ICE](https://webrtc.github.io/samples/src/content/peerconnection/trickle-ice/)

### Database Issues

```bash
# Access MySQL container
docker exec -it callapp-mysql mysql -u callapp_user -p

# Re-run seeder
docker exec callapp-backend npm run db:seed
```

## License

MIT

