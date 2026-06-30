import express from 'express';
import {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getParticipants,
} from '../controllers/eventRegistrationController.js';
import { protect, authorizeHead } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/events/:eventId/register', protect, registerForEvent);
router.delete('/events/:eventId/register', protect, cancelRegistration);
router.get('/events/my-registrations', protect, getMyRegistrations);
router.get('/events/:eventId/registrations', protect, authorizeHead, getParticipants);

export default router;
