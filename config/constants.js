/**
 * Application Constants
 * Centralized constants for the entire application
 */

// User Roles
const ROLES = {
  SUPERADMIN: 'superadmin',
  SCHOOL_ADMIN: 'school_admin',
};

// HTTP Status Codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
};

// Error Messages
const ERROR_MESSAGES = {
  // Authentication
  INVALID_CREDENTIALS: 'Invalid email or password',
  UNAUTHORIZED: 'Unauthorized access',
  TOKEN_REQUIRED: 'Authentication token is required',
  TOKEN_INVALID: 'Invalid or expired token',
  TOKEN_EXPIRED: 'Token has expired',
  
  // Authorization
  FORBIDDEN: 'You do not have permission to perform this action',
  INSUFFICIENT_PERMISSIONS: 'Insufficient permissions',
  
  // Validation
  VALIDATION_ERROR: 'Validation error',
  REQUIRED_FIELD: 'This field is required',
  INVALID_EMAIL: 'Invalid email format',
  INVALID_ID: 'Invalid ID format',
  
  // User
  USER_NOT_FOUND: 'User not found',
  USER_ALREADY_EXISTS: 'User with this email already exists',
  
  // School
  SCHOOL_NOT_FOUND: 'School not found',
  SCHOOL_ALREADY_EXISTS: 'School already exists',
  
  // Classroom
  CLASSROOM_NOT_FOUND: 'Classroom not found',
  CLASSROOM_FULL: 'Classroom has reached maximum capacity',
  
  // Student
  STUDENT_NOT_FOUND: 'Student not found',
  STUDENT_ALREADY_ENROLLED: 'Student is already enrolled in this school',
  
  // General
  RESOURCE_NOT_FOUND: 'Resource not found',
  INTERNAL_ERROR: 'Internal server error',
  BAD_REQUEST: 'Bad request',
};

// Success Messages
const SUCCESS_MESSAGES = {
  // Authentication
  LOGIN_SUCCESS: 'Login successful',
  REGISTER_SUCCESS: 'Registration successful',
  LOGOUT_SUCCESS: 'Logout successful',
  
  // CRUD Operations
  CREATED: 'Resource created successfully',
  UPDATED: 'Resource updated successfully',
  DELETED: 'Resource deleted successfully',
  RETRIEVED: 'Resource retrieved successfully',
  
  // School
  SCHOOL_CREATED: 'School created successfully',
  SCHOOL_UPDATED: 'School updated successfully',
  SCHOOL_DELETED: 'School deleted successfully',
  
  // Classroom
  CLASSROOM_CREATED: 'Classroom created successfully',
  CLASSROOM_UPDATED: 'Classroom updated successfully',
  CLASSROOM_DELETED: 'Classroom deleted successfully',
  
  // Student
  STUDENT_CREATED: 'Student enrolled successfully',
  STUDENT_UPDATED: 'Student updated successfully',
  STUDENT_DELETED: 'Student deleted successfully',
  STUDENT_TRANSFERRED: 'Student transferred successfully',
};

// Enrollment Status
const ENROLLMENT_STATUS = {
  ACTIVE: 'active',
  TRANSFERRED: 'transferred',
  INACTIVE: 'inactive',
  GRADUATED: 'graduated',
};

// Pagination Defaults
const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
};

// Rate Limiting
const RATE_LIMIT = {
  WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  MESSAGE: 'Too many requests from this IP, please try again later',
};

// Validation Rules
const VALIDATION_RULES = {
  PASSWORD_MIN_LENGTH: 6,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,
  EMAIL_MAX_LENGTH: 255,
  PHONE_REGEX: /^[+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/,
};

// Environment
const ENVIRONMENT = {
  DEVELOPMENT: 'development',
  PRODUCTION: 'production',
  TEST: 'test',
};

module.exports = {
  ROLES,
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  ENROLLMENT_STATUS,
  PAGINATION,
  RATE_LIMIT,
  VALIDATION_RULES,
  ENVIRONMENT,
};
