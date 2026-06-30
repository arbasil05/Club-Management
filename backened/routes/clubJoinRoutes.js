import express from 'express';
import {
  getClubs,
  createJoinRequest,
  getMyJoinRequests,
  cancelJoinRequest,
  getClubPendingRequests,
  approveJoinRequest,
  rejectJoinRequest,
  getClubMembers,
  approveAllJoinRequests,
} from '../controllers/clubJoinController.js';
import { protect, authorizeHead } from '../middleware/authMiddleware.js';

const router = express.Router();

// Clubs browsing & application
router.get('/clubs', getClubs);
router.post('/clubs/:clubId/request', protect, createJoinRequest);

// Student request status
router.get('/join-requests/me', protect, getMyJoinRequests);
router.delete('/join-requests/:id', protect, cancelJoinRequest);

// Club admin endpoints
router.get('/join-requests/club/:clubId', protect, authorizeHead, getClubPendingRequests);
router.patch('/join-requests/club/:clubId/approve-all', protect, authorizeHead, approveAllJoinRequests);
router.patch('/join-requests/:id/approve', protect, authorizeHead, approveJoinRequest);
router.patch('/join-requests/:id/reject', protect, authorizeHead, rejectJoinRequest);
router.get('/clubs/:clubId/members', protect, authorizeHead, getClubMembers);

export default router;
