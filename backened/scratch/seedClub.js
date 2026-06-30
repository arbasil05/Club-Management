import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Club from '../models/Club.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding...');

    const clubName = 'Coding Club';
    const existing = await Club.findOne({ name: clubName });

    if (existing) {
      console.log('Sample club already exists:', existing);
    } else {
      const club = await Club.create({
        name: clubName,
        description: 'A club dedicated to learning programming and coding.',
        capacity: 100,
      });
      console.log('Sample club created successfully:', club);
    }

    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding club:', error);
    process.exit(1);
  }
};

seed();
