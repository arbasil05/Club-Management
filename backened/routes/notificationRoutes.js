import express from 'express';
import {
  createNotification,
  getNotifications,
  readNotification,
  getUnreadCount,
} from '../controllers/notificationController.js';
import { protect, authorizeHead } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, authorizeHead, createNotification);
router.get('/', protect, getNotifications);
router.get('/unread-count', protect, getUnreadCount);
router.post('/:id/read', protect, readNotification);

export default router;
