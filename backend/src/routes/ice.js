const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');

const TURN_SECRET = process.env.TURN_SECRET || 'your-turn-secret';
const COTURN_IP = process.env.COTURN_IP || 'localhost';

// Generate time-limited TURN credentials
const generateTurnCredentials = (username) => {
  // Credentials expire in 24 hours
  const ttl = 86400;
  const timestamp = Math.floor(Date.now() / 1000) + ttl;
  const turnUsername = `${timestamp}:${username}`;
  
  const hmac = crypto.createHmac('sha1', TURN_SECRET);
  hmac.update(turnUsername);
  const turnPassword = hmac.digest('base64');

  return { turnUsername, turnPassword, ttl };
};

// Get ICE servers configuration
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { turnUsername, turnPassword, ttl } = generateTurnCredentials(req.userId);

    const iceServers = [
      // STUN server
      { urls: `stun:${COTURN_IP}:3478` },
      // TURN server (UDP)
      {
        urls: `turn:${COTURN_IP}:3478?transport=udp`,
        username: turnUsername,
        credential: turnPassword
      },
      // TURN server (TCP)
      {
        urls: `turn:${COTURN_IP}:3478?transport=tcp`,
        username: turnUsername,
        credential: turnPassword
      },
      // TURNS server (TLS) - if configured
      {
        urls: `turns:${COTURN_IP}:5349?transport=tcp`,
        username: turnUsername,
        credential: turnPassword
      }
    ];

    res.json({
      iceServers,
      ttl
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

