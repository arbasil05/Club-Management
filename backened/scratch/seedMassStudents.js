import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Club from '../models/Club.js';
import Student from '../models/Student.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding 150 mass students...');

    const musicClub = await Club.findOne({ name: 'Music Club' });
    if (!musicClub) {
      console.error('Music Club not found! Please run seedMoreClubs.js first.');
      process.exit(1);
    }

    const otherClubs = await Club.find({ _id: { $ne: musicClub._id } });

    const departments = ['Computer Science', 'English Literature', 'Electrical Engineering', 'Business Administration', 'Physical Education'];
    const genders = ['Male', 'Female', 'Other'];

    let musicClubCount = 0;
    let otherClubCount = 0;

    for (let i = 1; i <= 150; i++) {
      const indexStr = String(i).padStart(3, '0');
      const regNo = `STUDENT${indexStr}`;
      
      let assignedClubId = null;
      if (i <= 120) {
        assignedClubId = musicClub._id;
        musicClubCount++;
      } else if (otherClubs.length > 0) {
        const clubIdx = (i - 121) % otherClubs.length;
        assignedClubId = otherClubs[clubIdx]._id;
        otherClubCount++;
      }

      let student = await Student.findOne({ reg_no: regNo });
      if (!student) {
        student = await Student.create({
          reg_no: regNo,
          password: 'password123',
          name: `Student ${indexStr}`,
          year: (i % 4) + 1,
          department: departments[i % departments.length],
          phone: `999999${indexStr}`,
          gender: genders[i % genders.length],
          role: 'student',
          club: assignedClubId
        });
        console.log(`Created student: ${regNo}`);
      } else {
        console.log(`Student already exists: ${regNo}`);
        student.club = assignedClubId;
        await student.save();
      }
    }

    console.log(`\nSeeding completed:`);
    console.log(`- Total Students: 150`);
    console.log(`- Assigned to Music Club: ${musicClubCount}`);
    console.log(`- Assigned to other clubs: ${otherClubCount}`);

    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding mass students:', error);
    process.exit(1);
  }
};

seed();
