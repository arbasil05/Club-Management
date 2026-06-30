import express from 'express';
import {
  registerStudent,
  loginStudent,
  logoutStudent,
  getCurrentStudent,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerStudent);
router.post('/login', loginStudent);
router.post('/logout', logoutStudent);
router.get('/me', protect, getCurrentStudent);

export default router;
