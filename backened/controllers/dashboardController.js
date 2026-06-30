import mongoose from 'mongoose';
import Student from '../models/Student.js';
import Club from '../models/Club.js';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import EventAttendance from '../models/EventAttendance.js';
import Notification from '../models/Notification.js';
import NotificationRead from '../models/NotificationRead.js';
import ClubJoinRequest from '../models/ClubJoinRequest.js';
import { enrichEvent } from '../utils/eventHelper.js';

// @desc    Get student dashboard home page data
// @route   GET /api/dashboard/student
// @access  Private
const getStudentDashboard = async (req, res, next) => {
  try {
    const studentId = req.student._id;
    const clubId = req.student.club;

    const profile = {
      name: req.student.name,
      reg_no: req.student.reg_no,
      department: req.student.department,
      year: req.student.year,
      profilePicture: req.student.profilePicture || null,
      role: req.student.role,
    };

    const creditsPromise = EventAttendance.aggregate([
      { $match: { student: studentId, status: 'approved' } },
      { $group: { _id: null, total: { $sum: '$creditsEarned' } } },
    ]);

    const registeredEventsCountPromise = EventRegistration.countDocuments({
      student: studentId,
      status: 'registered',
    });

    const approvedAttendanceCountPromise = EventAttendance.countDocuments({
      student: studentId,
      status: 'approved',
    });

    const pendingAttendanceCountPromise = EventAttendance.countDocuments({
      student: studentId,
      status: 'pending',
    });

    const rejectedAttendanceCountPromise = EventAttendance.countDocuments({
      student: studentId,
      status: 'rejected',
    });

    const registrationsPromise = EventRegistration.find({
      student: studentId,
      status: 'registered',
    })
      .populate({
        path: 'event',
        populate: { path: 'club', select: 'name' },
      })
      .lean();

    let clubPromise = Promise.resolve(null);
    let clubMembersCountPromise = Promise.resolve(0);
    let notificationsPromise = Promise.resolve([]);
    let unreadCountPromise = Promise.resolve(0);
    let pendingJoinRequestPromise = Promise.resolve(null);

    if (clubId) {
      clubPromise = Club.findById(clubId).populate('overall_head', 'name').lean();
      clubMembersCountPromise = Student.countDocuments({ club: clubId });
      notificationsPromise = Notification.find({ club: clubId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('createdBy', 'name')
        .lean();

      unreadCountPromise = (async () => {
        const notificationIds = await Notification.find({ club: clubId }).distinct('_id');
        const readCount = await NotificationRead.countDocuments({
          student: studentId,
          notification: { $in: notificationIds },
        });
        return notificationIds.length - readCount;
      })();
    } else {
      pendingJoinRequestPromise = ClubJoinRequest.findOne({
        student: studentId,
        status: 'pending',
      })
        .populate('club', 'name description')
        .lean();
    }

    const [
      creditsAgg,
      registeredCount,
      approvedCount,
      pendingCount,
      rejectedCount,
      registrations,
      clubData,
      clubMembersCount,
      notifications,
      unreadNotificationCount,
      pendingJoinRequest,
    ] = await Promise.all([
      creditsPromise,
      registeredEventsCountPromise,
      approvedAttendanceCountPromise,
      pendingAttendanceCountPromise,
      rejectedAttendanceCountPromise,
      registrationsPromise,
      clubPromise,
      clubMembersCountPromise,
      notificationsPromise,
      unreadCountPromise,
      pendingJoinRequestPromise,
    ]);

    const totalCredits = creditsAgg[0]?.total || 0;
    const attendancePercentage =
      registeredCount > 0 ? Math.round((approvedCount / registeredCount) * 100) : 0;

    const statistics = {
      registeredEvents: registeredCount,
      approvedAttendanceCount: approvedCount,
      pendingAttendanceCount: pendingCount,
      rejectedAttendanceCount: rejectedCount,
      attendancePercentage,
    };

    const attendanceSummary = {
      approved: approvedCount,
      pending: pendingCount,
      rejected: rejectedCount,
    };

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const upcomingEvents = registrations
      .filter((r) => r.event && new Date(r.event.date) >= todayStart)
      .sort((a, b) => new Date(a.event.date) - new Date(b.event.date))
      .slice(0, 5)
      .map((r) => {
        const enriched = enrichEvent(r.event);
        return {
          event_name: enriched.event_name,
          date: enriched.date,
          venue: enriched.venue,
          type: enriched.type,
          registrationStatus: r.status,
          computedStatus: enriched.computedStatus,
        };
      });

    let clubInfo = null;
    if (clubData) {
      clubInfo = {
        name: clubData.name,
        description: clubData.description,
        overall_head: clubData.overall_head ? clubData.overall_head.name : null,
        committee: req.student.committee || null,
        totalMembers: clubMembersCount,
      };
    }

    res.status(200).json({
      success: true,
      message: 'Student dashboard data retrieved successfully',
      data: {
        profile,
        club: clubInfo,
        statistics,
        credits: totalCredits,
        attendanceSummary,
        upcomingEvents,
        recentNotifications: notifications,
        unreadNotificationCount,
        pendingJoinRequest,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get club head dashboard data
// @route   GET /api/dashboard/head
// @access  Private (Club head only)
const getHeadDashboard = async (req, res, next) => {
  try {
    const clubId = req.student.club;
    if (!clubId) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Club head must be associated with a club to access the head dashboard'],
      });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const eventIds = await Event.find({ club: clubId }).distinct('_id');
    const allEvents = await Event.find({ club: clubId }).lean();
    const enrichedAllEvents = allEvents.map(e => enrichEvent(e));

    const upcomingEventsCount = enrichedAllEvents.filter(e => e.computedStatus === 'upcoming').length;
    const eventsConductedCount = enrichedAllEvents.filter(e => e.computedStatus === 'completed').length;
    const upcomingEventsList = enrichedAllEvents
      .filter(e => e.computedStatus === 'upcoming')
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 5);

    const clubInfoPromise = Club.findById(clubId).select('name description capacity').lean();

    const membersCountPromise = Student.countDocuments({ club: clubId });

    const pendingRequestsCountPromise = ClubJoinRequest.countDocuments({
      club: clubId,
      status: 'pending',
    });

    const pendingAttendanceCountPromise = EventAttendance.countDocuments({
      event: { $in: eventIds },
      status: 'pending',
    });

    const notificationsSentCountPromise = Notification.countDocuments({ club: clubId });

    const creditsDistributedPromise = EventAttendance.aggregate([
      { $match: { event: { $in: eventIds }, status: 'approved' } },
      { $group: { _id: null, total: { $sum: '$creditsEarned' } } },
    ]);

    const pendingRequestsListPromise = ClubJoinRequest.find({
      club: clubId,
      status: 'pending',
    })
      .populate('student', 'name department year')
      .sort({ createdAt: 1 })
      .limit(5)
      .lean();

    const pendingAttendanceListPromise = EventAttendance.find({
      event: { $in: eventIds },
      status: 'pending',
    })
      .populate('student', 'name')
      .populate('event', 'event_name')
      .sort({ createdAt: 1 })
      .limit(5)
      .lean();

    const recentNotificationsPromise = Notification.find({ club: clubId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const [
      clubData,
      membersCount,
      pendingRequestsCount,
      pendingAttendanceCount,
      notificationsSentCount,
      creditsDistributedAgg,
      pendingRequestsList,
      pendingAttendanceList,
      recentNotifications,
    ] = await Promise.all([
      clubInfoPromise,
      membersCountPromise,
      pendingRequestsCountPromise,
      pendingAttendanceCountPromise,
      notificationsSentCountPromise,
      creditsDistributedPromise,
      pendingRequestsListPromise,
      pendingAttendanceListPromise,
      recentNotificationsPromise,
    ]);

    const creditsDistributed = creditsDistributedAgg[0]?.total || 0;

    const statistics = {
      members: membersCount,
      pendingJoinRequests: pendingRequestsCount,
      pendingAttendance: pendingAttendanceCount,
      upcomingEvents: upcomingEventsCount,
      eventsConducted: eventsConductedCount,
      notificationsSent: notificationsSentCount,
      creditsDistributed,
    };

    const upcomingEventIds = upcomingEventsList.map((e) => e._id);
    const regCounts = await EventRegistration.aggregate([
      { $match: { event: { $in: upcomingEventIds }, status: 'registered' } },
      { $group: { _id: '$event', count: { $sum: 1 } } },
    ]);

    const regCountsMap = regCounts.reduce((acc, curr) => {
      acc[curr._id.toString()] = curr.count;
      return acc;
    }, {});

    const upcomingEventsFormatted = upcomingEventsList.map((e) => ({
      event_name: e.event_name,
      date: e.date,
      venue: e.venue,
      registeredStudents: regCountsMap[e._id.toString()] || 0,
      computedStatus: e.computedStatus,
    }));

    const pendingJoinRequestsFormatted = pendingRequestsList.map((pr) => ({
      _id: pr._id,
      studentName: pr.student ? pr.student.name : 'Unknown',
      department: pr.student ? pr.student.department : 'Unknown',
      year: pr.student ? pr.student.year : 'Unknown',
      createdAt: pr.createdAt,
    }));

    const pendingAttendanceFormatted = pendingAttendanceList.map((pa) => ({
      _id: pa._id,
      studentName: pa.student ? pa.student.name : 'Unknown',
      eventName: pa.event ? pa.event.event_name : 'Unknown',
      otpSubmittedAt: pa.otpSubmittedAt,
    }));

    res.status(200).json({
      success: true,
      message: 'Head dashboard data retrieved successfully',
      data: {
        club: {
          name: clubData.name,
          description: clubData.description,
          capacity: clubData.capacity,
        },
        statistics,
        upcomingEvents: upcomingEventsFormatted,
        pendingJoinRequests: pendingJoinRequestsFormatted,
        pendingAttendance: pendingAttendanceFormatted,
        recentNotifications,
      },
    });
  } catch (error) {
    next(error);
  }
};

export { getStudentDashboard, getHeadDashboard };
