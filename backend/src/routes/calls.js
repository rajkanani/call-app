const express = require('express');
const router = express.Router();
const db = require('../models');
const { authMiddleware } = require('../middleware/auth');

// Get call history
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const calls = await db.CallHistory.findAndCountAll({
      where: {
        [db.Sequelize.Op.or]: [
          { callerId: req.userId },
          { receiverId: req.userId }
        ]
      },
      include: [
        {
          model: db.User,
          as: 'caller',
          attributes: ['id', 'displayName', 'avatar']
        },
        {
          model: db.User,
          as: 'receiver',
          attributes: ['id', 'displayName', 'avatar']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    // Transform to include direction
    const transformedCalls = calls.rows.map(call => {
      const callData = call.toJSON();
      callData.direction = call.callerId === req.userId ? 'outgoing' : 'incoming';
      callData.otherUser = call.callerId === req.userId ? callData.receiver : callData.caller;
      return callData;
    });

    res.json({
      calls: transformedCalls,
      total: calls.count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    next(error);
  }
});

// Log a call
router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { receiverId, callType, status, startTime, endTime, duration } = req.body;

    if (!receiverId) {
      return res.status(400).json({ error: 'Receiver ID is required' });
    }

    const call = await db.CallHistory.create({
      callerId: req.userId,
      receiverId,
      callType: callType || 'video',
      status: status || 'completed',
      startTime,
      endTime,
      duration
    });

    const callWithUsers = await db.CallHistory.findByPk(call.id, {
      include: [
        {
          model: db.User,
          as: 'caller',
          attributes: ['id', 'displayName', 'avatar']
        },
        {
          model: db.User,
          as: 'receiver',
          attributes: ['id', 'displayName', 'avatar']
        }
      ]
    });

    res.status(201).json({ call: callWithUsers });
  } catch (error) {
    next(error);
  }
});

// Update call (e.g., when ended)
router.patch('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, endTime, duration } = req.body;

    const call = await db.CallHistory.findOne({
      where: {
        id,
        [db.Sequelize.Op.or]: [
          { callerId: req.userId },
          { receiverId: req.userId }
        ]
      }
    });

    if (!call) {
      return res.status(404).json({ error: 'Call not found' });
    }

    await call.update({
      ...(status && { status }),
      ...(endTime && { endTime }),
      ...(duration !== undefined && { duration })
    });

    res.json({ call });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

