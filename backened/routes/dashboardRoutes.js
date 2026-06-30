import express from 'express';
import { getStudentDashboard, getHeadDashboard } from '../controllers/dashboardController.js';
import { protect, authorizeHead } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/student', protect, getStudentDashboard);
router.get('/head', protect, authorizeHead, getHeadDashboard);

export default router;
