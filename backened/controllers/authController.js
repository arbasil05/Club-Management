import Student from '../models/Student.js';
import generateToken from '../utils/generateToken.js';

// @desc    Register a new student
// @route   POST /api/auth/register
// @access  Public
const registerStudent = async (req, res, next) => {
  try {
    const { reg_no, password, name, year, department, phone, gender } = req.body;

    if (!reg_no || !password || !name || !year || !department || !phone || !gender) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Please provide all required fields: reg_no, password, name, year, department, phone, gender'],
      });
    }

    const studentExists = await Student.findOne({ reg_no });
    if (studentExists) {
      return res.status(409).json({
        success: false,
        message: 'Student registration conflict',
        errors: ['Student with this registration number already exists'],
      });
    }

    const student = await Student.create({
      reg_no,
      password,
      name,
      year,
      department,
      phone,
      gender,
    });

    if (student) {
      generateToken(res, student._id, student.role);

      const studentObj = student.toObject();
      delete studentObj.password;

      res.status(201).json({
        success: true,
        message: 'Student registered successfully',
        data: studentObj,
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid student data',
        errors: ['Could not create student'],
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Auth student & get token
// @route   POST /api/auth/login
// @access  Public
const loginStudent = async (req, res, next) => {
  try {
    const { reg_no, password } = req.body;

    if (!reg_no || !password) {
      return res.status(422).json({
        success: false,
        message: 'Validation Error',
        errors: ['Please provide both registration number and password'],
      });
    }

    const student = await Student.findOne({ reg_no }).select('+password');

    if (student && (await student.comparePassword(password))) {
      generateToken(res, student._id, student.role);

      const studentObj = student.toObject();
      delete studentObj.password;

      res.status(200).json({
        success: true,
        message: 'Logged in successfully',
        data: studentObj,
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Authentication failed',
        errors: ['Invalid registration number or password'],
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Logout student / clear cookie
// @route   POST /api/auth/logout
// @access  Public
const logoutStudent = async (req, res) => {
  res.cookie('jwt', '', {
    httpOnly: true,
    expires: new Date(0),
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: {},
  });
};

// @desc    Get current student profile
// @route   GET /api/auth/me
// @access  Private
const getCurrentStudent = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Student profile retrieved successfully',
      data: req.student,
    });
  } catch (error) {
    next(error);
  }
};

export {
  registerStudent,
  loginStudent,
  logoutStudent,
  getCurrentStudent,
};
