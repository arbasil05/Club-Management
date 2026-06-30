import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Club from '../models/Club.js';
import Committee from '../models/Committee.js';
import EventRegistration from '../models/EventRegistration.js';
import EventAttendance from '../models/EventAttendance.js';
import Notification from '../models/Notification.js';
import { paginate } from '../utils/paginate.js';
import { isValidObjectId } from '../utils/validation.js';
import { enrichEvent, getEventStartDateTime } from '../utils/eventHelper.js';

const parseTimeStrToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const cleanStr = timeStr.trim().toUpperCase();
  
  // Try 12-hour AM/PM format
  const match12 = cleanStr.match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3];
    
    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    
    return hours * 60 + minutes;
  }
  
  // Try 24-hour format
  const match24 = cleanStr.match(/^(\d{2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return hours * 60 + minutes;
  }
  
  return null;
};

// @desc    Create a new event
// @route   POST /api/events
// @access  Private (Club head only)
const createEvent = async (req, res, next) => {
  try {
    const {
      event_name,
      description,
      venue,
      date,
      start_time,
      end_time,
      capacity,
      type,
      credits,
      committee,
    } = req.body;

    if (!event_name || !date) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Please provide at least event_name and date'],
      });
    }

    const clubId = req.student.club;
    if (!clubId) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['You must be associated with a club to create an event'],
      });
    }

    if (capacity !== undefined && (typeof capacity !== 'number' || capacity <= 0 || !Number.isInteger(capacity))) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Capacity must be a positive integer greater than zero'],
      });
    }

    if (credits !== undefined && (typeof credits !== 'number' || credits < 0 || !Number.isInteger(credits))) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Credits must be a non-negative integer'],
      });
    }

    const eventDate = new Date(date);
    if (isNaN(eventDate.getTime())) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event date format'],
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (eventDate < today) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Event date cannot be in the past'],
      });
    }

    if (!start_time) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Start time is required'],
      });
    }

    if (!end_time) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['End time is required'],
      });
    }

    const startMinutes = parseTimeStrToMinutes(start_time);
    if (startMinutes === null) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid start time format'],
      });
    }

    const endMinutes = parseTimeStrToMinutes(end_time);
    if (endMinutes === null) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid end time format'],
      });
    }

    if (endMinutes <= startMinutes) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['End time must be later than start time'],
      });
    }

    const isToday = eventDate.toDateString() === new Date().toDateString();
    if (isToday) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      if (startMinutes <= currentMinutes) {
        return res.status(422).json({
          success: false,
          message: 'Validation Error',
          errors: ['Start time must be later than the current time for today\'s events'],
        });
      }
    }

    if (committee) {
      if (!isValidObjectId(committee)) {
        return res.status(422).json({
          success: false,
          message: 'Validation Error',
          errors: ['Invalid committee ID'],
        });
      }
      const committeeExists = await Committee.findById(committee);
      if (!committeeExists) {
        return res.status(404).json({
          success: false,
          message: 'Resource Not Found',
          errors: ['Committee not found'],
        });
      }
    }

    const event = await Event.create({
      event_name,
      description,
      venue,
      date: eventDate,
      start_time,
      end_time,
      capacity,
      type: type || 'everyone',
      credits: credits || 0,
      committee: committee || null,
      club: clubId,
    });

    // Automatically create a notification for all club members
    await Notification.create({
      title: event_name,
      message: description || 'No description provided.',
      club: clubId,
      createdBy: req.student._id,
    });

    const populatedEvent = await Event.findById(event._id)
      .populate('club')
      .populate('committee');

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: enrichEvent(populatedEvent),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all events for student's own club
// @route   GET /api/events
// @access  Private
const getEvents = async (req, res, next) => {
  try {
    const clubId = req.student.club;
    if (!clubId) {
      return res.status(200).json({
        success: true,
        message: 'Student does not belong to any club',
        data: [],
        pagination: { page: 1, limit: 10, totalPages: 0, totalItems: 0 },
      });
    }

    const { page, limit, search, status, type, sort } = req.query;

    const filterQuery = { club: clubId };
    if (search) {
      filterQuery.$or = [
        { event_name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }
    if (type) {
      filterQuery.type = type;
    }

    const sortOption = sort || { date: 1 }; // Default closest date first

    const allEvents = await Event.find(filterQuery)
      .sort(sortOption)
      .populate('club')
      .populate('committee')
      .lean();

    let enrichedEvents = allEvents.map(evt => enrichEvent(evt));

    if (status) {
      enrichedEvents = enrichedEvents.filter(evt => evt.computedStatus === status);
    }

    const totalItems = enrichedEvents.length;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const totalPages = Math.ceil(totalItems / limitNum);

    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = pageNum * limitNum;
    let dataItems = enrichedEvents.slice(startIndex, endIndex);

    if (req.student.role !== 'head') {
      const eventIds = dataItems.map(item => item._id);
      
      const registrations = await EventRegistration.find({
        event: { $in: eventIds },
        student: req.student._id
      });
      
      const attendances = await EventAttendance.find({
        event: { $in: eventIds },
        student: req.student._id
      });

      const slotLimitedEventIds = dataItems
        .filter(item => item.type === 'slot-limited')
        .map(item => item._id);
        
      const regCounts = await EventRegistration.aggregate([
        { $match: { event: { $in: slotLimitedEventIds }, status: 'registered' } },
        { $group: { _id: '$event', count: { $sum: 1 } } }
      ]);

      dataItems = dataItems.map(item => {
        const reg = registrations.find(r => r.event.toString() === item._id.toString());
        const att = attendances.find(a => a.event.toString() === item._id.toString());

        const isRegistered = reg ? reg.status === 'registered' : false;
        const registrationStatus = reg ? reg.status : null;
        
        let attendanceStatus = 'not_registered';
        if (reg && reg.status === 'registered') {
          if (!att) {
            attendanceStatus = 'registered';
          } else {
            attendanceStatus = att.status === 'pending' ? 'otp_submitted' : att.status;
          }
        }

        const countObj = regCounts.find(c => c._id.toString() === item._id.toString());
        const registeredCount = countObj ? countObj.count : 0;
        const isFull = item.type === 'slot-limited' && item.capacity ? registeredCount >= item.capacity : false;

        return {
          ...item,
          isRegistered,
          registrationStatus,
          attendanceStatus,
          registeredCount,
          isFull
        };
      });
    }

    res.status(200).json({
      success: true,
      message: 'Events retrieved successfully',
      data: dataItems,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages,
        totalItems,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event by ID (customized output)
// @route   GET /api/events/:id
// @access  Private
const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID'],
      });
    }

    let event = await Event.findById(id)
      .populate('club')
      .populate('committee');

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Event not found'],
      });
    }

    event = enrichEvent(event);

    // Only members of that club should be able to access the event
    if (!req.student.club || event.club._id.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You do not belong to the club organizing this event'],
      });
    }

    if (req.student.role === 'head') {
      const registeredCount = await EventRegistration.countDocuments({
        event: id,
        status: 'registered',
      });

      let remainingSeats = null;
      if (event.type === 'slot-limited') {
        remainingSeats = Math.max(0, (event.capacity || 0) - registeredCount);
      } else {
        remainingSeats = 'Unlimited';
      }

      const pendingAttendanceRequests = await EventAttendance.countDocuments({
        event: id,
        status: 'pending',
      });

      return res.status(200).json({
        success: true,
        message: 'Event details and statistics retrieved successfully',
        data: {
          event,
          registeredCount,
          remainingSeats,
          pendingAttendanceRequests,
        },
      });
    } else {
      const registration = await EventRegistration.findOne({
        event: id,
        student: req.student._id,
      });

      const isRegistered = registration ? registration.status === 'registered' : false;
      const registrationStatus = registration ? registration.status : null;

      let attendanceStatus = 'not_registered';
      if (registration && registration.status === 'registered') {
        const attendance = await EventAttendance.findOne({
          event: id,
          student: req.student._id,
        });

        if (!attendance) {
          attendanceStatus = 'registered';
        } else {
          if (attendance.status === 'pending') {
            attendanceStatus = 'otp_submitted';
          } else {
            attendanceStatus = attendance.status;
          }
        }
      }

      const registeredCount = await EventRegistration.countDocuments({
        event: id,
        status: 'registered',
      });
      const isFull = event.type === 'slot-limited' && event.capacity ? registeredCount >= event.capacity : false;

      return res.status(200).json({
        success: true,
        message: 'Event retrieved successfully',
        data: {
          event,
          isRegistered,
          registrationStatus,
          attendanceStatus,
          registeredCount,
          isFull,
        },
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Update an event
// @route   PATCH /api/events/:id
// @access  Private (Club head only)
const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID'],
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Event not found'],
      });
    }

    // Verify the head belongs to the same club as the event
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not authorized to update this club\'s events'],
      });
    }

    const {
      event_name,
      description,
      venue,
      date,
      start_time,
      end_time,
      capacity,
      type,
      credits,
      status,
      committee,
    } = req.body;

    const eventStart = getEventStartDateTime(event.date, event.start_time);
    if (new Date() >= eventStart) {
      const isOnlyCancelling = status === 'cancelled' &&
        event_name === undefined &&
        description === undefined &&
        venue === undefined &&
        date === undefined &&
        start_time === undefined &&
        end_time === undefined &&
        capacity === undefined &&
        type === undefined &&
        credits === undefined &&
        committee === undefined;

      if (!isOnlyCancelling) {
        return res.status(400).json({
          success: false,
          message: 'Operation failed',
          errors: ['Editing is restricted once the event has started. You can only cancel the event.'],
        });
      }
    }

    if (capacity !== undefined && (typeof capacity !== 'number' || capacity <= 0 || !Number.isInteger(capacity))) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Capacity must be a positive integer greater than zero'],
      });
    }

    if (credits !== undefined && (typeof credits !== 'number' || credits < 0 || !Number.isInteger(credits))) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Credits must be a non-negative integer'],
      });
    }

    const checkDate = date !== undefined ? new Date(date) : event.date;
    const checkStartTime = start_time !== undefined ? start_time : event.start_time;
    const checkEndTime = end_time !== undefined ? end_time : event.end_time;

    if (date !== undefined && isNaN(checkDate.getTime())) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event date format'],
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date !== undefined && checkDate < today) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Event date cannot be in the past'],
      });
    }

    const startMinutes = parseTimeStrToMinutes(checkStartTime);
    if (checkStartTime && startMinutes === null) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid start time format'],
      });
    }

    const endMinutes = parseTimeStrToMinutes(checkEndTime);
    if (checkEndTime && endMinutes === null) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid end time format'],
      });
    }

    if (startMinutes !== null && endMinutes !== null && endMinutes <= startMinutes) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['End time must be later than start time'],
      });
    }

    const isToday = checkDate.toDateString() === new Date().toDateString();
    if (isToday && startMinutes !== null) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      if ((date !== undefined || start_time !== undefined) && startMinutes <= currentMinutes) {
        return res.status(422).json({
          success: false,
          message: 'Validation Error',
          errors: ['Start time must be later than the current time for today\'s events'],
        });
      }
    }

    if (committee) {
      if (!isValidObjectId(committee)) {
        return res.status(422).json({
          success: false,
          message: 'Validation Error',
          errors: ['Invalid committee ID'],
        });
      }
      const committeeExists = await Committee.findById(committee);
      if (!committeeExists) {
        return res.status(404).json({
          success: false,
          message: 'Resource Not Found',
          errors: ['Committee not found'],
        });
      }
    }

    if (event_name !== undefined) event.event_name = event_name;
    if (description !== undefined) event.description = description;
    if (venue !== undefined) event.venue = venue;
    if (date !== undefined) event.date = new Date(date);
    if (start_time !== undefined) event.start_time = start_time;
    if (end_time !== undefined) event.end_time = end_time;
    if (capacity !== undefined) event.capacity = capacity;
    if (type !== undefined) event.type = type;
    if (credits !== undefined) event.credits = credits;
    if (status !== undefined) event.status = status;
    if (committee !== undefined) event.committee = committee || null;

    await event.save();

    const populatedEvent = await Event.findById(id)
      .populate('club')
      .populate('committee');

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: enrichEvent(populatedEvent),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (Club head only)
const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid event ID'],
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Event not found'],
      });
    }

    // Verify the head belongs to the same club as the event
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not authorized to delete this club\'s events'],
      });
    }

    await Event.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a full event dashboard for club head management
// @route   GET /api/events/:id/dashboard
// @access  Private (Head)
const getEventDashboard = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(422).json({ success: false, message: 'Validation Error', errors: ['Invalid event ID format'] });
    }

    let event = await Event.findById(id).populate('committee').populate('club', 'name');
    if (!event) {
      return res.status(404).json({ success: false, message: 'Resource Not Found', errors: ['Event not found'] });
    }

    event = enrichEvent(event);

    // Ensure head owns this event
    if (!req.student.club || event.club._id.toString() !== req.student.club.toString()) {
      return res.status(403).json({ success: false, message: 'Action Forbidden', errors: ['Not authorized'] });
    }

    // ── Registrations ──────────────────────────────────────────────────────────
    const registrations = await EventRegistration.find({ event: id, status: 'registered' })
      .populate('student', 'name reg_no department year phone gender')
      .sort({ registeredAt: 1 })
      .lean();

    const registeredCount = registrations.length;
    const capacity = event.capacity;
    const registrationSummary = {
      registered: registeredCount,
      capacity: capacity ?? null,
      remaining: capacity != null ? Math.max(0, capacity - registeredCount) : null,
      percentage: capacity ? Math.round((registeredCount / capacity) * 100) : null,
    };

    // ── Attendance ─────────────────────────────────────────────────────────────
    const attendanceRequests = await EventAttendance.find({ event: id })
      .populate('student', 'name reg_no department year')
      .populate('approvedBy', 'name')
      .sort({ otpSubmittedAt: -1 })
      .lean();

    const pending   = attendanceRequests.filter(r => r.status === 'pending').length;
    const approved  = attendanceRequests.filter(r => r.status === 'approved').length;
    const rejected  = attendanceRequests.filter(r => r.status === 'rejected').length;
    const creditsDistributed = approved * (event.credits || 0);
    const attendanceRate = registeredCount > 0 ? Math.round((approved / registeredCount) * 100) : 0;

    const attendanceSummary = {
      pending,
      approved,
      rejected,
      creditsDistributed,
      attendanceRate,
      attendanceOpen: event.attendance?.attendanceOpen ?? false,
      otpActive: !!(event.attendance?.otpExpiresAt && new Date(event.attendance.otpExpiresAt) > new Date()),
      otpExpiresAt: event.attendance?.otpExpiresAt ?? null,
      currentOtp: event.attendance?.currentOtp ?? null,
    };

    // ── Activity Timeline ──────────────────────────────────────────────────────
    const timeline = [];

    timeline.push({ type: 'event_created', label: 'Event Created', at: event.createdAt });

    if (event.attendance?.otpGeneratedAt) {
      timeline.push({ type: 'otp_generated', label: 'Attendance Opened / OTP Generated', at: event.attendance.otpGeneratedAt });
    }

    registrations.forEach(r => {
      timeline.push({ type: 'student_registered', label: `${r.student?.name} registered`, at: r.registeredAt || r.createdAt, studentId: r.student?._id });
    });

    attendanceRequests.forEach(r => {
      timeline.push({ type: 'otp_submitted', label: `${r.student?.name} submitted OTP (${r.status})`, at: r.otpSubmittedAt || r.createdAt, studentId: r.student?._id });
      if (r.approvedAt) {
        timeline.push({ type: r.status === 'approved' ? 'attendance_approved' : 'attendance_rejected', label: `Attendance ${r.status} — ${r.student?.name}`, at: r.approvedAt, studentId: r.student?._id });
      }
    });

    timeline.sort((a, b) => new Date(a.at) - new Date(b.at));

    res.status(200).json({
      success: true,
      message: 'Event dashboard retrieved successfully',
      data: {
        event,
        registrationSummary,
        attendanceSummary,
        registeredStudents: registrations,
        attendanceRequests,
        activityTimeline: timeline,
      },
    });
  } catch (error) {
    next(error);
  }
};

export {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getEventDashboard,
};
