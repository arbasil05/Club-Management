import jwt from 'jsonwebtoken';
import Student from '../models/Student.js';

const protect = async (req, res, next) => {
  const token = req.cookies.jwt;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const student = await Student.findById(decoded.studentId);
    
    if (!student) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, student not found',
      });
    }

    req.student = student;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, invalid token',
    });
  }
};

const authorizeHead = (req, res, next) => {
  if (req.student && req.student.role === 'head') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Only club heads are authorized to perform this action',
    });
  }
};

export { protect, authorizeHead };
