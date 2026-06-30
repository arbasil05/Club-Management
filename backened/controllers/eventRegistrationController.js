import mongoose from 'mongoose';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import Student from '../models/Student.js';
import { paginate } from '../utils/paginate.js';
import { isValidObjectId } from '../utils/validation.js';
import { enrichEvent, getEventDateTime } from '../utils/eventHelper.js';

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const cleanStr = timeStr.trim().toUpperCase();
  
  const match12 = cleanStr.match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3];
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  
  const match24 = cleanStr.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    return hours * 60 + minutes;
  }
  
  return 0;
};

// @desc    Register for an event
// @route   POST /api/events/:eventId/register
// @access  Private (Student)
const registerForEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const studentId = req.student._id;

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
        errors: ['Event does not exist'],
      });
    }

    // Verify student belongs to the organizing club
    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Student belongs to another club and cannot register'],
      });
    }

    // Verify event has not started
    const eventStart = getEventDateTime(event.date, event.start_time, true);
    if (new Date() > eventStart) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Event has already started'],
      });
    }

    // Verify active registration
    let registration = await EventRegistration.findOne({ event: eventId, student: studentId });

    if (registration && registration.status === 'registered') {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Student already has an active registration'],
      });
    }

    // If slot-limited, enforce capacity
    if (event.type === 'slot-limited') {
      const activeCount = await EventRegistration.countDocuments({
        event: eventId,
        status: 'registered',
      });

      if (event.capacity && activeCount >= event.capacity) {
        return res.status(400).json({
          success: false,
          message: 'Operation failed',
          errors: ['Event registration is full.'],
        });
      }
    }

    // Time conflict validation
    const newStart = parseTimeToMinutes(event.start_time);
    const newEnd = parseTimeToMinutes(event.end_time);

    const activeRegs = await EventRegistration.find({
      student: studentId,
      status: 'registered'
    })
    .select('event')
    .populate({
      path: 'event',
      select: 'event_name date start_time end_time status'
    });

    let conflictingEvent = null;
    const newEventDateStr = new Date(event.date).toDateString();

    for (const reg of activeRegs) {
      if (!reg.event) continue;

      const existingEvent = enrichEvent(reg.event);

      // Ignore completed or cancelled events
      if (existingEvent.computedStatus === 'completed' || existingEvent.computedStatus === 'cancelled') {
        continue;
      }

      // Compare only events occurring on the same calendar date
      if (newEventDateStr !== new Date(existingEvent.date).toDateString()) {
        continue;
      }

      const existingStart = parseTimeToMinutes(existingEvent.start_time);
      const existingEnd = parseTimeToMinutes(existingEvent.end_time);

      if (newStart < existingEnd && newEnd > existingStart) {
        conflictingEvent = existingEvent;
        break;
      }
    }

    if (conflictingEvent) {
      return res.status(409).json({
        success: false,
        message: 'You are already registered for another event during this time.',
        data: {
          conflictingEvent: {
            id: conflictingEvent._id,
            name: conflictingEvent.event_name,
            date: conflictingEvent.date,
            startTime: conflictingEvent.start_time,
            endTime: conflictingEvent.end_time
          }
        }
      });
    }

    if (registration) {
      registration.status = 'registered';
      registration.registeredAt = new Date();
      registration.cancelledAt = null;
      await registration.save();
    } else {
      registration = await EventRegistration.create({
        event: eventId,
        student: studentId,
        status: 'registered',
        registeredAt: new Date(),
      });
    }

    const populatedReg = await EventRegistration.findById(registration._id)
      .populate('student', '-password')
      .populate('event');

    const regObj = populatedReg.toObject();
    if (regObj.event) {
      regObj.event = enrichEvent(regObj.event);
    }

    res.status(201).json({
      success: true,
      message: 'Registered for event successfully',
      data: regObj,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate Resource Conflict',
        errors: ['Student already has an active registration'],
      });
    }
    next(error);
  }
};

// @desc    Cancel registration for an event
// @route   DELETE /api/events/:eventId/register
// @access  Private (Student)
const cancelRegistration = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const studentId = req.student._id;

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

    // Verify event has not started
    const eventStart = getEventDateTime(event.date, event.start_time, true);
    if (new Date() > eventStart) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Cannot cancel registration after the event has started'],
      });
    }

    const registration = await EventRegistration.findOne({
      event: eventId,
      student: studentId,
      status: 'registered',
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['No active registration found for this event'],
      });
    }

    registration.status = 'cancelled';
    registration.cancelledAt = new Date();
    await registration.save();

    res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully',
      data: registration,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the student's own upcoming registrations
// @route   GET /api/events/my-registrations
// @access  Private (Student)
const getMyRegistrations = async (req, res, next) => {
  try {
    const studentId = req.student._id;
    const { page, limit } = req.query;

    const filterQuery = {
      student: studentId,
      status: 'registered',
    };

    // First get the paginated registrations
    const paginatedResult = await paginate(
      EventRegistration,
      filterQuery,
      { page, limit },
      [
        {
          path: 'event',
          populate: { path: 'club' },
        },
      ]
    );

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Filter only upcoming events from the paginated set (or we can query directly by checking the populated field, but since Mongoose paginate is applied at registration collection, doing it in memory or filtering is standard).
    // Let's filter in memory
    const items = paginatedResult.items
      .filter((r) => r.event)
      .map((r) => {
        r.event = enrichEvent(r.event);
        return r;
      })
      .filter((r) => new Date(r.event.date) >= todayStart)
      .sort((a, b) => new Date(a.event.date) - new Date(b.event.date));

    res.status(200).json({
      success: true,
      message: 'Upcoming registrations retrieved successfully',
      data: items,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get event participants (Club head only)
// @route   GET /api/events/:eventId/registrations
// @access  Private (Club head only)
const getParticipants = async (req, res, next) => {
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

    if (!req.student.club || event.club.toString() !== req.student.club.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Action Forbidden',
        errors: ['Access denied: You are not authorized to view this event\'s participants'],
      });
    }

    const filterQuery = {
      event: eventId,
      status: 'registered',
    };

    const paginatedResult = await paginate(
      EventRegistration,
      filterQuery,
      { page, limit },
      [{ path: 'student', select: 'name reg_no department year' }]
    );

    const list = paginatedResult.items.map((r) => ({
      name: r.student ? r.student.name : 'Unknown',
      reg_no: r.student ? r.student.reg_no : 'Unknown',
      department: r.student ? r.student.department : 'Unknown',
      year: r.student ? r.student.year : 'Unknown',
      registrationTime: r.registeredAt || r.createdAt,
    }));

    // Sort alphabetically by student name
    list.sort((a, b) => a.name.localeCompare(b.name));

    res.status(200).json({
      success: true,
      message: 'Participants list retrieved successfully',
      data: list,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getParticipants,
};
