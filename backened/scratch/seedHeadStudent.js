import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Club from '../models/Club.js';
import Student from '../models/Student.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding student head...');

    const club = await Club.findOne({ name: 'Coding Club' });
    if (!club) {
      console.error('Coding Club not found. Please run seedClub.js first.');
      process.exit(1);
    }

    const regNo = 'HEAD001';
    let student = await Student.findOne({ reg_no: regNo });

    if (student) {
      console.log('Student head already exists:', student);
    } else {
      student = await Student.create({
        reg_no: regNo,
        password: 'password123',
        name: 'Alex Johnson',
        year: 3,
        department: 'Computer Science',
        phone: '1234567890',
        gender: 'Male',
        role: 'head',
        club: club._id,
      });
      console.log('Student head created successfully:', student);
    }

    club.overall_head = student._id;
    await club.save();
    console.log('Assigned student as overall head of Coding Club.');

    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding student head:', error);
    process.exit(1);
  }
};

seed();
