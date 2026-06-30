import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    event_name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
    },
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: [true, 'Club reference is required'],
    },
    committee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Committee',
      default: null,
    },
    date: {
      type: Date,
      default: null,
    },
    venue: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    capacity: {
      type: Number,
      default: null,
    },
    type: {
      type: String,
      enum: {
        values: ['everyone', 'slot-limited'],
        message: '{VALUE} is not a valid event type',
      },
      default: 'everyone',
    },
    credits: {
      type: Number,
      default: 0,
    },
    start_time: {
      type: String,
      trim: true,
      default: null,
    },
    end_time: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: ['upcoming', 'completed', 'cancelled'],
        message: '{VALUE} is not a valid status',
      },
      default: 'upcoming',
    },
    attendance: {
      attendanceOpen: {
        type: Boolean,
        default: false,
      },
      currentOtp: {
        type: String,
        default: null,
      },
      otpGeneratedAt: {
        type: Date,
        default: null,
      },
      otpExpiresAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

const Event = mongoose.model('Event', eventSchema);

export default Event;
