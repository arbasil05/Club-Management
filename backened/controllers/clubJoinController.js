import mongoose from 'mongoose';
import Club from '../models/Club.js';
import Student from '../models/Student.js';
import ClubJoinRequest from '../models/ClubJoinRequest.js';
import { paginate } from '../utils/paginate.js';
import { isValidObjectId } from '../utils/validation.js';

// @desc    Get all available clubs
// @route   GET /api/clubs
// @access  Public
const getClubs = async (req, res, next) => {
  try {
    const { page, limit, search, sort } = req.query;

    let filterQuery = {};
    if (search) {
      filterQuery.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const sortOption = sort || { name: 1 }; // Default sort by name

    const paginatedResult = await paginate(
      Club,
      filterQuery,
      { page, limit, sort: sortOption },
      [
        { path: 'overall_head', select: 'name reg_no department' },
        { path: 'department_heads', select: 'name reg_no department' },
      ]
    );

    res.status(200).json({
      success: true,
      message: 'Clubs retrieved successfully',
      data: paginatedResult.items,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request to join a club
// @route   POST /api/clubs/:clubId/request
// @access  Private
const createJoinRequest = async (req, res, next) => {
  try {
    const { clubId } = req.params;
    const student = req.student;

    if (!isValidObjectId(clubId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid club ID format'],
      });
    }

    // 1. Verify student is in first year
    if (student.year !== 1) {
      return res.status(400).json({
        success: false,
        message: 'Application rejected',
        errors: ['Only first-year students are allowed to request joining a club'],
      });
    }

    // 2. Verify student has not already joined a club
    if (student.club) {
      return res.status(400).json({
        success: false,
        message: 'Application rejected',
        errors: ['You already belong to a club and cannot apply again'],
      });
    }

    // 3. Verify no pending request already exists
    const pendingRequest = await ClubJoinRequest.findOne({
      student: student._id,
      status: 'pending',
    });
    if (pendingRequest) {
      return res.status(400).json({
        success: false,
        message: 'Application rejected',
        errors: ['You already have a pending join request'],
      });
    }

    // 4. Verify the club exists
    const club = await Club.findById(clubId);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Club not found'],
      });
    }

    // Verify capacity limits
    const presentMembers = await Student.countDocuments({ club: clubId });
    if (club.capacity && presentMembers >= club.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Application rejected',
        errors: ['Club is full'],
      });
    }

    const pendingRequests = await ClubJoinRequest.countDocuments({ club: clubId, status: 'pending' });
    if (club.capacity && (presentMembers + pendingRequests) >= club.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Application rejected',
        errors: ['Maximum request capacity reached'],
      });
    }

    // 5. Create a pending request
    const request = await ClubJoinRequest.create({
      student: student._id,
      club: clubId,
      status: 'pending',
    });

    const populatedRequest = await ClubJoinRequest.findById(request._id)
      .populate('student', '-password')
      .populate('club')
      .populate('reviewedBy', '-password');

    res.status(201).json({
      success: true,
      message: 'Join request submitted successfully',
      data: populatedRequest,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate Resource Conflict',
        errors: ['You have already requested to join this club'],
      });
    }
    next(error);
  }
};

// @desc    Get the authenticated student's own request
// @route   GET /api/join-requests/me
// @access  Private
const getMyJoinRequests = async (req, res, next) => {
  try {
    const { page, limit } = req.query;

    const filterQuery = { student: req.student._id };

    const paginatedResult = await paginate(
      ClubJoinRequest,
      filterQuery,
      { page, limit, sort: { createdAt: -1 } },
      [
        { path: 'student', select: '-password' },
        { path: 'club' },
        { path: 'reviewedBy', select: '-password' },
      ]
    );

    res.status(200).json({
      success: true,
      message: 'Your join requests retrieved successfully',
      data: paginatedResult.items,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel/delete own pending request
// @route   DELETE /api/join-requests/:id
// @access  Private
const cancelJoinRequest = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid request ID format'],
      });
    }

    const request = await ClubJoinRequest.findById(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Join request not found'],
      });
    }

    // Verify ownership
    if (request.student.toString() !== req.student._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Not authorized to cancel this request'],
      });
    }

    // Only pending requests can be cancelled
    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: [`Cannot cancel request that is already ${request.status}`],
      });
    }

    await ClubJoinRequest.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Join request cancelled successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get every pending request for a club (Club admin)
// @route   GET /api/join-requests/club/:clubId
// @access  Private (Club head only)
const getClubPendingRequests = async (req, res, next) => {
  try {
    const { clubId } = req.params;
    const { page, limit, status } = req.query;

    if (!isValidObjectId(clubId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid club ID format'],
      });
    }

    const club = await Club.findById(clubId);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Club not found'],
      });
    }

    // Filter by query status (e.g. pending, approved, rejected) or default to pending
    const filterQuery = {
      club: clubId,
      status: status || 'pending',
    };

    const paginatedResult = await paginate(
      ClubJoinRequest,
      filterQuery,
      { page, limit, sort: { createdAt: 1 } }, // oldest first by default
      [
        { path: 'student', select: 'name department year' },
        { path: 'club' },
        { path: 'reviewedBy', select: '-password' },
      ]
    );

    res.status(200).json({
      success: true,
      message: 'Club join requests retrieved successfully',
      data: paginatedResult.items,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve a join request
// @route   PATCH /api/join-requests/:id/approve
// @access  Private (Club head only)
const approveJoinRequest = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid request ID format'],
      });
    }

    const request = await ClubJoinRequest.findById(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Join request not found'],
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: [`Request has already been reviewed and is ${request.status}`],
      });
    }

    const applicant = await Student.findById(request.student);
    if (!applicant) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Applicant student record not found'],
      });
    }

    if (applicant.club) {
      request.status = 'rejected';
      request.reviewedBy = req.student._id;
      request.reviewedAt = new Date();
      await request.save();

      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Student already belongs to a club. Request auto-rejected.'],
      });
    }

    // Verify club capacity before approving
    const presentMembers = await Student.countDocuments({ club: request.club });
    const club = await Club.findById(request.club);
    if (club && club.capacity && presentMembers >= club.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Cannot approve request: Club is full'],
      });
    }

    // Assign student to the club
    applicant.club = request.club;
    await applicant.save();

    // Approve the request
    request.status = 'approved';
    request.reviewedBy = req.student._id;
    request.reviewedAt = new Date();
    await request.save();

    const populatedRequest = await ClubJoinRequest.findById(id)
      .populate('student', '-password')
      .populate('club')
      .populate('reviewedBy', '-password');

    res.status(200).json({
      success: true,
      message: 'Join request approved successfully',
      data: populatedRequest,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject a join request
// @route   PATCH /api/join-requests/:id/reject
// @access  Private (Club head only)
const rejectJoinRequest = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid request ID format'],
      });
    }

    const request = await ClubJoinRequest.findById(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Join request not found'],
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: [`Request has already been reviewed and is ${request.status}`],
      });
    }

    // Reject the request
    request.status = 'rejected';
    request.reviewedBy = req.student._id;
    request.reviewedAt = new Date();
    await request.save();

    const populatedRequest = await ClubJoinRequest.findById(id)
      .populate('student', '-password')
      .populate('club')
      .populate('reviewedBy', '-password');

    res.status(200).json({
      success: true,
      message: 'Join request rejected successfully',
      data: populatedRequest,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all members of a club (Club admin)
// @route   GET /api/clubs/:clubId/members
// @access  Private (Club head only)
const getClubMembers = async (req, res, next) => {
  try {
    const { clubId } = req.params;
    const { page, limit } = req.query;

    if (!isValidObjectId(clubId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid club ID format'],
      });
    }

    const club = await Club.findById(clubId);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Club not found'],
      });
    }

    const filterQuery = { club: clubId };

    const paginatedResult = await paginate(
      Student,
      filterQuery,
      { page, limit, sort: { name: 1 } },
      []
    );

    res.status(200).json({
      success: true,
      message: 'Club members retrieved successfully',
      data: paginatedResult.items,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve all pending join requests for a club
// @route   PATCH /api/join-requests/club/:clubId/approve-all
// @access  Private (Club head only)
const approveAllJoinRequests = async (req, res, next) => {
  try {
    const { clubId } = req.params;

    if (!isValidObjectId(clubId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid club ID format'],
      });
    }

    // Verify ownership
    if (req.student.club.toString() !== clubId) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['You are not authorized to manage this club'],
      });
    }

    const club = await Club.findById(clubId);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Club not found'],
      });
    }

    // Find all pending requests
    const pendingRequests = await ClubJoinRequest.find({
      club: clubId,
      status: 'pending',
    });

    if (pendingRequests.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['No pending requests to approve'],
      });
    }

    // Calculate present members
    const presentMembers = await Student.countDocuments({ club: clubId });
    const capacity = club.capacity || Infinity;

    // Approve only up to the available capacity
    const availableSlots = Math.max(0, capacity - presentMembers);

    if (club.capacity && availableSlots === 0) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Cannot approve requests: Club is full'],
      });
    }

    const requestsToApprove = club.capacity 
      ? pendingRequests.slice(0, availableSlots)
      : pendingRequests;

    const approvedStudentIds = [];
    const approvedRequestIds = [];

    for (const request of requestsToApprove) {
      const applicant = await Student.findById(request.student);
      if (applicant && !applicant.club) {
        applicant.club = clubId;
        await applicant.save();

        request.status = 'approved';
        request.reviewedBy = req.student._id;
        request.reviewedAt = new Date();
        await request.save();

        approvedStudentIds.push(applicant._id);
        approvedRequestIds.push(request._id);
      } else if (applicant && applicant.club) {
        request.status = 'rejected';
        request.reviewedBy = req.student._id;
        request.reviewedAt = new Date();
        await request.save();
      }
    }

    res.status(200).json({
      success: true,
      message: `Successfully approved ${approvedRequestIds.length} join requests`,
      data: {
        approvedRequestsCount: approvedRequestIds.length,
        approvedRequestIds,
        approvedStudentIds,
      },
    });
  } catch (error) {
    next(error);
  }
};

export {
  getClubs,
  createJoinRequest,
  getMyJoinRequests,
  cancelJoinRequest,
  getClubPendingRequests,
  approveJoinRequest,
  rejectJoinRequest,
  getClubMembers,
  approveAllJoinRequests,
};
