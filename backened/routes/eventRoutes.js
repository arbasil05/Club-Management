import express from 'express';
import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getEventDashboard,
} from '../controllers/eventController.js';
import { getMyRegistrations } from '../controllers/eventRegistrationController.js';
import { protect, authorizeHead } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, authorizeHead, createEvent);
router.get('/', protect, getEvents);
router.get('/my-registrations', protect, getMyRegistrations);
router.get('/:id/dashboard', protect, authorizeHead, getEventDashboard);
router.get('/:id', protect, getEventById);
router.patch('/:id', protect, authorizeHead, updateEvent);
router.delete('/:id', protect, authorizeHead, deleteEvent);

export default router;
