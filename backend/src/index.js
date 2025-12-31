require('dotenv').config();
const express = require('express');
const { createServer } = require('http');
const cors = require('cors');
const morgan = require('morgan');
const { Server } = require('socket.io');

// Import routes
const authRoutes = require('./routes/auth');
const contactRoutes = require('./routes/contacts');
const callRoutes = require('./routes/calls');
const iceRoutes = require('./routes/ice');

// Import socket handler
const setupSignaling = require('./socket/signaling');

// Import database
const db = require('./models');

const app = express();
const httpServer = createServer(app);

// Socket.IO setup
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? process.env.FRONTEND_URL 
      : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL 
    : ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json());

// HTTP request logger (Morgan)
// Custom format for API logging
morgan.token('response-time-ms', (req, res) => {
  return `${res['response-time']}ms`;
});

if (process.env.NODE_ENV === 'production') {
  // Production: Use combined format (more detailed, only errors)
  app.use(morgan('combined', {
    skip: (req, res) => res.statusCode < 400, // Only log errors in production
    stream: {
      write: (message) => {
        console.log(message.trim());
      }
    }
  }));
} else {
  // Development: Custom format with response time
  app.use(morgan(':method :url :status :response-time-ms - :res[content-length]', {
    skip: (req) => req.path === '/health' // Skip health check logs
  }));
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/ice-servers', iceRoutes);

// Setup Socket.IO signaling
setupSignaling(io);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// Start server
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // Sync database
    await db.sequelize.sync({ alter: true });
    console.log('✅ Database synced successfully');

    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 Socket.IO ready for connections`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

