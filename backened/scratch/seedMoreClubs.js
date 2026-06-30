import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Club from '../models/Club.js';
import Student from '../models/Student.js';

dotenv.config();

const newClubsData = [
  {
    name: 'Robotics Club',
    description: 'Fostering innovation in robotics, automation, and AI.',
    capacity: 80,
    head: {
      reg_no: 'HEAD002',
      name: 'Sarah Connor',
      department: 'Electrical Engineering',
      phone: '9876543210',
      gender: 'Female',
      year: 3
    }
  },
  {
    name: 'Debate Society',
    description: 'Developing public speaking, logical reasoning, and debating skills.',
    capacity: 50,
    head: {
      reg_no: 'HEAD003',
      name: 'John Doe',
      department: 'English Literature',
      phone: '8765432109',
      gender: 'Male',
      year: 2
    }
  },
  {
    name: 'Music Club',
    description: 'Gathering musicians, singers, and music lovers to perform and collaborate.',
    capacity: 120,
    head: {
      reg_no: 'HEAD004',
      name: 'Emily Davis',
      department: 'Performing Arts',
      phone: '7654321098',
      gender: 'Female',
      year: 4
    }
  },
  {
    name: 'Photography Club',
    description: 'Capturing moments, learning camera controls, and visual storytelling.',
    capacity: 60,
    head: {
      reg_no: 'HEAD005',
      name: 'Michael Scott',
      department: 'Business Administration',
      phone: '6543210987',
      gender: 'Male',
      year: 3
    }
  },
  {
    name: 'Sports Club',
    description: 'Organizing athletic events, matches, and promoting a healthy lifestyle.',
    capacity: 150,
    head: {
      reg_no: 'HEAD006',
      name: 'David Beckham',
      department: 'Physical Education',
      phone: '5432109876',
      gender: 'Male',
      year: 3
    }
  }
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding 5 more clubs and heads...');

    for (const data of newClubsData) {
      let club = await Club.findOne({ name: data.name });
      if (!club) {
        club = await Club.create({
          name: data.name,
          description: data.description,
          capacity: data.capacity
        });
        console.log(`Club created: ${data.name}`);
      } else {
        console.log(`Club already exists: ${data.name}`);
      }

      let student = await Student.findOne({ reg_no: data.head.reg_no });
      if (!student) {
        student = await Student.create({
          reg_no: data.head.reg_no,
          password: 'password123',
          name: data.head.name,
          year: data.head.year,
          department: data.head.department,
          phone: data.head.phone,
          gender: data.head.gender,
          role: 'head',
          club: club._id
        });
        console.log(`Student head created: ${data.head.name} (${data.head.reg_no})`);
      } else {
        console.log(`Student head already exists: ${data.head.name}`);
        student.role = 'head';
        student.club = club._id;
        await student.save();
      }

      club.overall_head = student._id;
      await club.save();
      console.log(`Assigned overall head for ${data.name}\n`);
    }

    await mongoose.connection.close();
    console.log('MongoDB connection closed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seed();
