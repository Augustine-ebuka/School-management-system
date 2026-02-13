require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectDB } = require('./config/index.js');
const { errorHandler, notFound, apiLimiter } = require('./mws/index.js');
require('./connect/models/Users.js');
require('./connect/models/Schools.js');
require('./connect/models/Classroom.js');
require('./connect/models/Student.js');

/**
 * Initialize Express Application
 */
const app = express();

// Connect to Database
connectDB();

// Security Middleware
app.use(helmet()); // Set security HTTP headers
app.use(cors()); // Enable CORS

// Body Parser Middleware
app.use(express.json({ limit: '10mb' })); // Parse JSON bodies
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // Parse URL-encoded bodies

// API Rate Limiting
app.use('/api', apiLimiter);

// Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API Routes
app.use('/api/auth', require('./loaders/authRoutes.js'));
app.use('/api/schools', require('./loaders/schoolRoutes.js'));
app.use('/api/classrooms', require('./loaders/classroomRoutes.js'));
app.use('/api/students', require('./loaders/studentRoutes.js'));

// Welcome Route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to School Management System API by Obetta Augustine',
    version: '1.0.0',
    documentation: '/api/docs',
  });
});

// 404 Handler - Must be after all routes
app.use(notFound);

// Error Handler - Must be last
app.use(errorHandler);

module.exports = app;
