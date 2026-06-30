import mongoose from 'mongoose';

const committeeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Committee name is required'],
      trim: true,
    },
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: [true, 'Club reference is required'],
    },
    head: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      default: null,
    },
    capacity: {
      type: Number,
      default: null,
    },
    description: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Committee = mongoose.model('Committee', committeeSchema);

export default Committee;
