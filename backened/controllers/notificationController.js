import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import NotificationRead from '../models/NotificationRead.js';
import { paginate } from '../utils/paginate.js';
import { isValidObjectId } from '../utils/validation.js';

// @desc    Create a new notification
// @route   POST /api/notifications
// @access  Private (Club head only)
const createNotification = async (req, res, next) => {
  try {
    const { title, message } = req.body;

    if (!title || !message) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Please provide both title and message'],
      });
    }

    const clubId = req.student.club;
    if (!clubId) {
      return res.status(400).json({
        success: false,
        message: 'Operation failed',
        errors: ['Student must belong to a club to create a notification'],
      });
    }

    const notification = await Notification.create({
      title,
      message,
      club: clubId,
      createdBy: req.student._id,
    });

    const populatedNotification = await Notification.findById(notification._id)
      .populate('createdBy', 'name reg_no');

    res.status(201).json({
      success: true,
      message: 'Notification created successfully',
      data: populatedNotification,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all notifications for the student's club
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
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

    const { page, limit, search, read, sort } = req.query;

    const filterQuery = { club: clubId };
    if (search) {
      filterQuery.$or = [
        { title: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } },
      ];
    }

    // Enforce read status filtering
    if (read !== undefined) {
      const readRecords = await NotificationRead.find({ student: req.student._id }).distinct('notification');
      if (read === 'true') {
        filterQuery._id = { $in: readRecords };
      } else if (read === 'false') {
        filterQuery._id = { $nin: readRecords };
      }
    }

    const sortOption = sort || { createdAt: -1 }; // default newest first

    const paginatedResult = await paginate(
      Notification,
      filterQuery,
      { page, limit, sort: sortOption },
      [{ path: 'createdBy', select: 'name reg_no' }]
    );

    res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: paginatedResult.items,
      pagination: paginatedResult.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a notification as read
// @route   POST /api/notifications/:id/read
// @access  Private
const readNotification = async (req, res, next) => {
  try {
    const notificationId = req.params.id;

    if (!isValidObjectId(notificationId)) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Invalid notification ID format'],
      });
    }

    const notificationExists = await Notification.findById(notificationId);
    if (!notificationExists) {
      return res.status(404).json({
        success: false,
        message: 'Resource Not Found',
        errors: ['Notification not found'],
      });
    }

    try {
      await NotificationRead.create({
        notification: notificationId,
        student: req.student._id,
      });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get unread notification count
// @route   GET /api/notifications/unread-count
// @access  Private
const getUnreadCount = async (req, res, next) => {
  try {
    const clubId = req.student.club;
    if (!clubId) {
      return res.status(200).json({
        success: true,
        data: { count: 0 },
      });
    }

    const notificationIds = await Notification.find({ club: clubId }).distinct('_id');

    const readCount = await NotificationRead.countDocuments({
      student: req.student._id,
      notification: { $in: notificationIds },
    });

    const unreadCount = notificationIds.length - readCount;

    res.status(200).json({
      success: true,
      data: { count: unreadCount },
    });
  } catch (error) {
    next(error);
  }
};

export {
  createNotification,
  getNotifications,
  readNotification,
  getUnreadCount,
};
