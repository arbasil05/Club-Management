import mongoose from 'mongoose';
import Event from '../models/Event.js';
import EventAttendance from '../models/EventAttendance.js';
import Student from '../models/Student.js';
import EventRegistration from '../models/EventRegistration.js';
import { paginate } from '../utils/paginate.js';
import { isValidObjectId } from '../utils/validation.js';
import { enrichEvent, getEventStartDateTime, getEventEndDateTime } from '../utils/eventHelper.js';

// @desc    Start/Open attendance and generate OTP
// @route   POST /api/events/:eventId/attendance/start
// @access  Private (Club head only)
const startAttendance = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    if (!isValidObjectId(eventId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID format'],
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Event not found'],
      });
    }

    // Verify ownership (head of same club)
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not the head of the club organizing this event'],
      });
    }

    // Verify the event has officially started
    const eventStart = getEventStartDateTime(event.date, event.start_time);
    if (process.env.NODE_ENV !== 'test' && new Date() < eventStart) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Attendance session cannot be started before the event has officially started'],
      });
    }

    // Verify the attendance window (Event End Time + 15 minutes)
    const eventEndTime = getEventEndDateTime(event.date, event.end_time);
    const attendanceLimit = new Date(eventEndTime.getTime() + 15 * 60 * 1000);
    if (process.env.NODE_ENV !== 'test' && new Date() > attendanceLimit) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Attendance window has expired for this event (Event End Time + 15 minutes limit)'],
      });
    }

    // Generate random 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    event.attendance.attendanceOpen = true;
    event.attendance.currentOtp = otp;
    event.attendance.otpGeneratedAt = new Date();
    event.attendance.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration

    await event.save();

    res.status(200).json({
      success: true,
      message: 'Attendance started and OTP generated successfully',
      data: { otp },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Close attendance
// @route   POST /api/events/:eventId/attendance/close
// @access  Private (Club head only)
const closeAttendance = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    if (!isValidObjectId(eventId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID format'],
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Event not found'],
      });
    }

    // Verify ownership
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not the head of the club organizing this event'],
      });
    }

    event.attendance.attendanceOpen = false;
    event.attendance.currentOtp = null;
    event.attendance.otpGeneratedAt = null;
    event.attendance.otpExpiresAt = null;

    await event.save();

    res.status(200).json({
      success: true,
      message: 'Attendance closed successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Student submits OTP for attendance
// @route   POST /api/events/:eventId/attendance
// @access  Private (Student)
const submitOtp = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const { otp } = req.body;

    if (!otp) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Please provide the OTP'],
      });
    }

    if (!isValidObjectId(eventId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID format'],
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Event not found'],
      });
    }

    // Verify student belongs to the same club as the event
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You do not belong to the club organizing this event'],
      });
    }

    // Verify student has an active registration for this event
    const activeRegistration = await EventRegistration.findOne({
      event: eventId,
      student: req.student._id,
      status: 'registered',
    });

    if (!activeRegistration) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['You must have an active registration for this event to submit attendance'],
      });
    }

    // Verify attendance is open
    if (!event.attendance.attendanceOpen) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Attendance is not currently open for this event'],
      });
    }

    // Verify the attendance window (Event End Time + 15 minutes)
    const eventEndTime = getEventEndDateTime(event.date, event.end_time);
    const attendanceLimit = new Date(eventEndTime.getTime() + 15 * 60 * 1000);
    if (process.env.NODE_ENV !== 'test' && new Date() > attendanceLimit) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Attendance submission window has expired for this event'],
      });
    }

    // Verify OTP matches
    if (event.attendance.currentOtp !== otp.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Invalid OTP code'],
      });
    }

    // Verify OTP is not expired
    if (new Date() > new Date(event.attendance.otpExpiresAt)) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['OTP has expired. Please ask the club head for a new code.'],
      });
    }

    // Check if student already submitted attendance
    const alreadySubmitted = await EventAttendance.findOne({
      event: eventId,
      student: req.student._id,
    });

    if (alreadySubmitted) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['You have already submitted attendance for this event'],
      });
    }

    // Create pending attendance request
    const attendance = await EventAttendance.create({
      event: eventId,
      student: req.student._id,
      status: 'pending',
      otpSubmittedAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Attendance submitted successfully. Waiting for approval.',
      data: attendance,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate Resource Conflict',
        errors: ['You have already submitted attendance for this event'],
      });
    }
    next(error);
  }
};

// @desc    Get pending attendance requests for an event
// @route   GET /api/events/:eventId/attendance/pending
// @access  Private (Club head only)
const getPendingAttendance = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const { page, limit } = req.query;

    if (!isValidObjectId(eventId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID format'],
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Event not found'],
      });
    }

    // Verify ownership
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not authorized to view this event\'s attendance records'],
      });
    }

    const filterQuery = {
      event: eventId,
      status: 'pending',
    };

    const paginatedResult = await paginate(
      EventAttendance,
      filterQuery,
      { page, limit, sort: { otpSubmittedAt: 1 } },
      [{ path: 'student', select: 'name department year' }]
    );

    res.status(200).json({
      success: true,
      message: 'Pending attendance requests retrieved successfully',
      data: paginatedResult.items,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve attendance request
// @route   PATCH /api/attendance/:attendanceId/approve
// @access  Private (Club head only)
const approveAttendance = async (req, res, next) => {
  try {
    const { attendanceId } = req.params;

    if (!isValidObjectId(attendanceId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid attendance ID format'],
      });
    }

    const attendance = await EventAttendance.findById(attendanceId);
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Attendance record not found'],
      });
    }

    const event = await Event.findById(attendance.event);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Associated event not found'],
      });
    }

    // Verify the head belongs to the same club as the event
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not authorized to approve attendance for this event'],
      });
    }

    // Verify the attendance window
    const eventEndTime = getEventEndDateTime(event.date, event.end_time);
    const attendanceLimit = new Date(eventEndTime.getTime() + 15 * 60 * 1000);
    if (process.env.NODE_ENV !== 'test' && new Date() > attendanceLimit) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Attendance approval window has expired for this event'],
      });
    }

    if (attendance.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: [`Attendance request has already been reviewed and is ${attendance.status}`],
      });
    }

    attendance.status = 'approved';
    attendance.approvedBy = req.student._id;
    attendance.approvedAt = new Date();
    attendance.creditsEarned = event.credits || 0;

    await attendance.save();

    const populatedRecord = await EventAttendance.findById(attendanceId)
      .populate('student', 'name department year')
      .populate('approvedBy', 'name');

    res.status(200).json({
      success: true,
      message: 'Attendance approved successfully',
      data: populatedRecord,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject attendance request
// @route   PATCH /api/attendance/:attendanceId/reject
// @access  Private (Club head only)
const rejectAttendance = async (req, res, next) => {
  try {
    const { attendanceId } = req.params;

    if (!isValidObjectId(attendanceId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid attendance ID format'],
      });
    }

    const attendance = await EventAttendance.findById(attendanceId);
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Attendance record not found'],
      });
    }

    const event = await Event.findById(attendance.event);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Associated event not found'],
      });
    }

    // Verify the head belongs to the same club as the event
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not authorized to reject attendance for this event'],
      });
    }

    // Verify the attendance window
    const eventEndTime = getEventEndDateTime(event.date, event.end_time);
    const attendanceLimit = new Date(eventEndTime.getTime() + 15 * 60 * 1000);
    if (process.env.NODE_ENV !== 'test' && new Date() > attendanceLimit) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Attendance rejection window has expired for this event'],
      });
    }

    if (attendance.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: [`Attendance request has already been reviewed and is ${attendance.status}`],
      });
    }

    attendance.status = 'rejected';
    attendance.approvedBy = req.student._id;
    attendance.approvedAt = new Date();

    await attendance.save();

    const populatedRecord = await EventAttendance.findById(attendanceId)
      .populate('student', 'name department year')
      .populate('approvedBy', 'name');

    res.status(200).json({
      success: true,
      message: 'Attendance rejected successfully',
      data: populatedRecord,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the student's own attendance status for an event
// @route   GET /api/events/:eventId/my-attendance
// @access  Private (Student / Head)
const getMyAttendanceStatus = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    if (!isValidObjectId(eventId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID format'],
      });
    }

    const attendance = await EventAttendance.findOne({
      event: eventId,
      student: req.student._id,
    }).populate('approvedBy', 'name');

    if (!attendance) {
      return res.status(200).json({
        success: true,
        message: 'No attendance record exists for this event',
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Attendance record retrieved successfully',
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the student's own attendance records (history)
// @route   GET /api/attendance/my-records
// @access  Private (Student)
const getMyAttendanceRecords = async (req, res, next) => {
  try {
    const studentId = req.student._id;
    const { page, limit } = req.query;

    const filterQuery = {
      student: studentId,
    };

    const paginatedResult = await paginate(
      EventAttendance,
      filterQuery,
      { page, limit, sort: { createdAt: -1 } },
      [
        {
          path: 'event',
          populate: { path: 'club', select: 'name' },
        },
      ]
    );

    const enrichedItems = paginatedResult.items.map(item => {
      if (item.event) {
        item.event = enrichEvent(item.event);
      }
      return item;
    });

    res.status(200).json({
      success: true,
      message: 'My attendance records retrieved successfully',
      data: enrichedItems,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export {
  startAttendance,
  closeAttendance,
  submitOtp,
  getPendingAttendance,
  approveAttendance,
  rejectAttendance,
  getMyAttendanceStatus,
  getMyAttendanceRecords,
};
