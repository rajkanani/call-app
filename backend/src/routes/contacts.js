const express = require('express');
const router = express.Router();
const db = require('../models');
const { authMiddleware } = require('../middleware/auth');

// Get all contacts
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const contacts = await db.Contact.findAll({
      where: { userId: req.userId },
      include: [{
        model: db.User,
        as: 'contactUser',
        attributes: ['id', 'email', 'displayName', 'avatar', 'isOnline', 'lastSeen']
      }],
      order: [['isFavorite', 'DESC'], ['createdAt', 'DESC']]
    });

    res.json({ contacts });
  } catch (error) {
    next(error);
  }
});

// Add contact
router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { contactUserId, nickname } = req.body;

    if (!contactUserId) {
      return res.status(400).json({ error: 'Contact user ID is required' });
    }

    if (contactUserId === req.userId) {
      return res.status(400).json({ error: 'Cannot add yourself as a contact' });
    }

    // Check if contact user exists
    const contactUser = await db.User.findByPk(contactUserId);
    if (!contactUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already a contact
    const existingContact = await db.Contact.findOne({
      where: { userId: req.userId, contactUserId }
    });

    if (existingContact) {
      return res.status(409).json({ error: 'Contact already exists' });
    }

    // Create contact
    const contact = await db.Contact.create({
      userId: req.userId,
      contactUserId,
      nickname
    });

    // Fetch with user data
    const contactWithUser = await db.Contact.findByPk(contact.id, {
      include: [{
        model: db.User,
        as: 'contactUser',
        attributes: ['id', 'email', 'displayName', 'avatar', 'isOnline', 'lastSeen']
      }]
    });

    res.status(201).json({ contact: contactWithUser });
  } catch (error) {
    next(error);
  }
});

// Update contact
router.patch('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nickname, isFavorite, isBlocked } = req.body;

    const contact = await db.Contact.findOne({
      where: { id, userId: req.userId }
    });

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    await contact.update({
      ...(nickname !== undefined && { nickname }),
      ...(isFavorite !== undefined && { isFavorite }),
      ...(isBlocked !== undefined && { isBlocked })
    });

    const updatedContact = await db.Contact.findByPk(contact.id, {
      include: [{
        model: db.User,
        as: 'contactUser',
        attributes: ['id', 'email', 'displayName', 'avatar', 'isOnline', 'lastSeen']
      }]
    });

    res.json({ contact: updatedContact });
  } catch (error) {
    next(error);
  }
});

// Delete contact
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;

    const contact = await db.Contact.findOne({
      where: { id, userId: req.userId }
    });

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    await contact.destroy();

    res.json({ message: 'Contact removed successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

