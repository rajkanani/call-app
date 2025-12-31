const { verifyToken } = require('../middleware/auth');
const db = require('../models');

// Store active connections
const activeUsers = new Map(); // userId -> socketId
const activeCalls = new Map(); // callId -> { caller, receiver, startTime }

const setupSignaling = (io) => {
  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyToken(token);
      const user = await db.User.findByPk(decoded.userId);

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`✅ User connected: ${socket.user.displayName} (${socket.userId})`);

    // Store user connection
    activeUsers.set(socket.userId, socket.id);

    // Update user status in DB
    await db.User.update(
      { isOnline: true, socketId: socket.id },
      { where: { id: socket.userId } }
    );

    // Notify contacts about online status
    broadcastUserStatus(io, socket.userId, true);

    // Join personal room for direct messages
    socket.join(socket.userId);

    // ==================== CALL EVENTS ====================

    // Initiate a call
    socket.on('call:initiate', async (data) => {
      const { targetUserId, callType } = data;
      
      const targetSocketId = activeUsers.get(targetUserId);
      
      if (!targetSocketId) {
        socket.emit('call:error', { 
          error: 'User is offline',
          code: 'USER_OFFLINE'
        });
        return;
      }

      // Check if target is already in a call
      for (const [, call] of activeCalls) {
        if (call.caller === targetUserId || call.receiver === targetUserId) {
          socket.emit('call:error', { 
            error: 'User is busy',
            code: 'USER_BUSY'
          });
          return;
        }
      }

      const callId = `call_${Date.now()}_${socket.userId}`;
      
      activeCalls.set(callId, {
        caller: socket.userId,
        receiver: targetUserId,
        callType,
        startTime: null,
        status: 'ringing'
      });

      // Notify the target user
      io.to(targetSocketId).emit('call:incoming', {
        callId,
        callType,
        caller: {
          id: socket.user.id,
          displayName: socket.user.displayName,
          avatar: socket.user.avatar
        }
      });

      // Confirm to caller
      socket.emit('call:initiated', { callId, targetUserId });

      console.log(`📞 Call initiated: ${socket.userId} -> ${targetUserId}`);
    });

    // Send WebRTC offer
    socket.on('call:offer', async (data) => {
      const { callId, targetUserId, offer } = data;
      
      const targetSocketId = activeUsers.get(targetUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:offer', {
          callId,
          offer,
          caller: {
            id: socket.user.id,
            displayName: socket.user.displayName,
            avatar: socket.user.avatar
          }
        });
      }
    });

    // Send WebRTC answer
    socket.on('call:answer', async (data) => {
      const { callId, targetUserId, answer } = data;
      
      const call = activeCalls.get(callId);
      if (call) {
        call.status = 'connected';
        call.startTime = new Date();
      }

      const targetSocketId = activeUsers.get(targetUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:answer', {
          callId,
          answer
        });
      }

      console.log(`✅ Call answered: ${callId}`);
    });

    // Exchange ICE candidates
    socket.on('call:ice-candidate', async (data) => {
      const { callId, targetUserId, candidate } = data;
      
      const targetSocketId = activeUsers.get(targetUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:ice-candidate', {
          callId,
          candidate
        });
      }
    });

    // Reject incoming call
    socket.on('call:reject', async (data) => {
      const { callId, reason } = data;
      
      const call = activeCalls.get(callId);
      
      if (call) {
        const callerSocketId = activeUsers.get(call.caller);
        
        if (callerSocketId) {
          io.to(callerSocketId).emit('call:rejected', {
            callId,
            reason: reason || 'declined'
          });
        }

        // Log the call as rejected
        await db.CallHistory.create({
          callerId: call.caller,
          receiverId: call.receiver,
          callType: call.callType,
          status: 'rejected'
        });

        activeCalls.delete(callId);
        console.log(`❌ Call rejected: ${callId}`);
      }
    });

    // End call
    socket.on('call:end', async (data) => {
      const { callId, targetUserId } = data;
      
      const call = activeCalls.get(callId);
      
      if (call) {
        const endTime = new Date();
        const duration = call.startTime 
          ? Math.floor((endTime - call.startTime) / 1000) 
          : 0;

        // Notify the other participant
        const targetSocketId = activeUsers.get(targetUserId);
        if (targetSocketId) {
          io.to(targetSocketId).emit('call:ended', {
            callId,
            endedBy: socket.userId,
            duration
          });
        }

        // Log the call
        if (call.startTime) {
          await db.CallHistory.create({
            callerId: call.caller,
            receiverId: call.receiver,
            callType: call.callType,
            status: 'completed',
            startTime: call.startTime,
            endTime,
            duration
          });
        } else {
          await db.CallHistory.create({
            callerId: call.caller,
            receiverId: call.receiver,
            callType: call.callType,
            status: 'missed'
          });
        }

        activeCalls.delete(callId);
        console.log(`📴 Call ended: ${callId} (${duration}s)`);
      }
    });

    // ==================== PRESENCE EVENTS ====================

    // Get online status of contacts
    socket.on('presence:check', async (data) => {
      const { userIds } = data;
      
      const statuses = {};
      for (const userId of userIds) {
        statuses[userId] = activeUsers.has(userId);
      }
      
      socket.emit('presence:status', { statuses });
    });

    // ==================== DISCONNECT ====================

    socket.on('disconnect', async () => {
      console.log(`❌ User disconnected: ${socket.user.displayName}`);

      // Clean up active calls
      for (const [callId, call] of activeCalls) {
        if (call.caller === socket.userId || call.receiver === socket.userId) {
          const otherUserId = call.caller === socket.userId ? call.receiver : call.caller;
          const otherSocketId = activeUsers.get(otherUserId);
          
          if (otherSocketId) {
            io.to(otherSocketId).emit('call:ended', {
              callId,
              endedBy: socket.userId,
              reason: 'disconnected'
            });
          }

          // Log as failed if was in progress
          if (call.status === 'connected') {
            const endTime = new Date();
            const duration = call.startTime 
              ? Math.floor((endTime - call.startTime) / 1000) 
              : 0;

            await db.CallHistory.create({
              callerId: call.caller,
              receiverId: call.receiver,
              callType: call.callType,
              status: 'failed',
              startTime: call.startTime,
              endTime,
              duration
            });
          }

          activeCalls.delete(callId);
        }
      }

      // Remove from active users
      activeUsers.delete(socket.userId);

      // Update DB
      await db.User.update(
        { isOnline: false, lastSeen: new Date(), socketId: null },
        { where: { id: socket.userId } }
      );

      // Notify contacts
      broadcastUserStatus(io, socket.userId, false);
    });
  });

  // Helper to broadcast user status to their contacts
  async function broadcastUserStatus(io, userId, isOnline) {
    try {
      const contacts = await db.Contact.findAll({
        where: { contactUserId: userId },
        attributes: ['userId']
      });

      for (const contact of contacts) {
        const socketId = activeUsers.get(contact.userId);
        if (socketId) {
          io.to(socketId).emit('user:status', {
            userId,
            isOnline,
            lastSeen: new Date()
          });
        }
      }
    } catch (error) {
      console.error('Error broadcasting user status:', error);
    }
  }
};

module.exports = setupSignaling;

