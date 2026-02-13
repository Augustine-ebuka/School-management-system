import { ROLES, HTTP_STATUS, ERROR_MESSAGES } from '../config/constants';

/**
 * Authorization Middleware
 * Checks if user has required role(s)
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      // User should be attached by authenticate middleware
      if (!req.user) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.UNAUTHORIZED,
        });
      }

      // Check if user's role is in allowed roles
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN,
        });
      }

      next();
    } catch (error) {
      return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.INTERNAL_ERROR,
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  };
};

/**
 * Check if user is superadmin
 */
const isSuperAdmin = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    if (req.user.role !== ROLES.SUPERADMIN) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: 'Only superadmins can access this resource',
      });
    }

    next();
  } catch (error) {
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Check if user is school admin
 */
const isSchoolAdmin = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    if (req.user.role !== ROLES.SCHOOL_ADMIN) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: 'Only school administrators can access this resource',
      });
    }

    next();
  } catch (error) {
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Check if user owns the resource or is superadmin
 * Attaches schoolId to request for school admins
 */
const checkSchoolAccess = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    // Superadmin has access to all schools
    if (req.user.role === ROLES.SUPERADMIN) {
      // For superadmin, schoolId might come from params or body
      req.schoolId = req.params.schoolId || req.body.schoolId || null;
      return next();
    }

    // School admin can only access their assigned school
    if (req.user.role === ROLES.SCHOOL_ADMIN) {
      if (!req.user.schoolId) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: 'School admin must be assigned to a school',
        });
      }

      // Attach school ID to request
      req.schoolId = req.user.schoolId;

      // If schoolId is in params, verify it matches user's school
      if (req.params.schoolId && req.params.schoolId !== req.user.schoolId.toString()) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: 'You can only access resources from your assigned school',
        });
      }

      return next();
    }

    return res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      message: ERROR_MESSAGES.FORBIDDEN,
    });
  } catch (error) {
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Verify user has access to specific school resource
 * Used for operations like updating/deleting schools
 */
const verifySchoolOwnership = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    // Superadmin can access any school
    if (req.user.role === ROLES.SUPERADMIN) {
      return next();
    }

    // School admin can only access their own school
    if (req.user.role === ROLES.SCHOOL_ADMIN) {
      const schoolId = req.params.schoolId || req.params.id;

      if (!schoolId) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: 'School ID is required',
        });
      }

      if (!req.user.schoolId || schoolId !== req.user.schoolId.toString()) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: 'You can only access your assigned school',
        });
      }

      return next();
    }

    return res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      message: ERROR_MESSAGES.FORBIDDEN,
    });
  } catch (error) {
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

export default {
  authorize,
  isSuperAdmin,
  isSchoolAdmin,
  checkSchoolAccess,
  verifySchoolOwnership,
};