import express from 'express';
import {
  startAttendance,
  closeAttendance,
  submitOtp,
  getPendingAttendance,
  approveAttendance,
  rejectAttendance,
  getMyAttendanceStatus,
  getMyAttendanceRecords,
} from '../controllers/attendanceController.js';
import { protect, authorizeHead } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/events/:eventId/attendance/start', protect, authorizeHead, startAttendance);
router.post('/events/:eventId/attendance/close', protect, authorizeHead, closeAttendance);
router.post('/events/:eventId/attendance', protect, submitOtp);
router.get('/events/:eventId/attendance/pending', protect, authorizeHead, getPendingAttendance);
router.get('/events/:eventId/my-attendance', protect, getMyAttendanceStatus);
router.get('/attendance/my-records', protect, getMyAttendanceRecords);

router.patch('/attendance/:attendanceId/approve', protect, authorizeHead, approveAttendance);
router.patch('/attendance/:attendanceId/reject', protect, authorizeHead, rejectAttendance);

export default router;
