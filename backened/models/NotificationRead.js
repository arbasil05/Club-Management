import mongoose from 'mongoose';

const notificationReadSchema = new mongoose.Schema(
  {
    notification: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Notification',
      required: [true, 'Notification reference is required'],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required'],
    },
    readAt: {
      type: Date,
      default: Date.now,
    },
  }
);

// Compound unique index to ensure a student marks a notification as read only once
notificationReadSchema.index({ notification: 1, student: 1 }, { unique: true });

const NotificationRead = mongoose.model('NotificationRead', notificationReadSchema);

export default NotificationRead;
