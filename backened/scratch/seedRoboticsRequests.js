import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Club from '../models/Club.js';
import Student from '../models/Student.js';
import ClubJoinRequest from '../models/ClubJoinRequest.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding Robotics Club join requests...');

    const roboticsClub = await Club.findOne({ name: 'Robotics Club' });
    if (!roboticsClub) {
      console.error('Robotics Club not found! Please run seedMoreClubs.js first.');
      process.exit(1);
    }

    const departments = ['Computer Science', 'English Literature', 'Electrical Engineering', 'Business Administration', 'Physical Education'];
    const genders = ['Male', 'Female', 'Other'];

    let requestCount = 0;

    for (let i = 1; i <= 50; i++) {
      const indexStr = String(i).padStart(3, '0');
      const regNo = `ROBOTICS${indexStr}`;

      let student = await Student.findOne({ reg_no: regNo });
      if (!student) {
        student = await Student.create({
          reg_no: regNo,
          password: 'password123',
          name: `Robotics Student ${indexStr}`,
          year: 1,
          department: departments[i % departments.length],
          phone: `988888${indexStr}`,
          gender: genders[i % genders.length],
          role: 'student',
          club: null
        });
        console.log(`Created student: ${regNo}`);
      } else {
        console.log(`Student already exists: ${regNo}`);
      }

      const existingReq = await ClubJoinRequest.findOne({
        student: student._id,
        club: roboticsClub._id
      });

      if (!existingReq) {
        const presentMembers = await Student.countDocuments({ club: roboticsClub._id });
        const pendingRequests = await ClubJoinRequest.countDocuments({ club: roboticsClub._id, status: 'pending' });

        if (roboticsClub.capacity && presentMembers >= roboticsClub.capacity) {
          console.log(`[Validation] Robotics Club is full. Cannot seed request for ${regNo}`);
          continue;
        }

        if (roboticsClub.capacity && (presentMembers + pendingRequests) >= roboticsClub.capacity) {
          console.log(`[Validation] Robotics Club request capacity reached. Cannot seed request for ${regNo}`);
          continue;
        }

        await ClubJoinRequest.create({
          student: student._id,
          club: roboticsClub._id,
          status: 'pending'
        });
        console.log(`Submitted join request for: ${regNo}`);
        requestCount++;
      } else {
        console.log(`Join request already exists for: ${regNo}`);
      }
    }

    console.log(`\nSeeding completed:`);
    console.log(`- Total new join requests created: ${requestCount}`);

    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding Robotics Club requests:', error);
    process.exit(1);
  }
};

seed();
