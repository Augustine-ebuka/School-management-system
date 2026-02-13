import { sign } from 'jsonwebtoken';
import { User } from '../connect/models';
import { jwtConfig, getTokenOptions } from '../config/jwt';
import { ROLES, ERROR_MESSAGES, SUCCESS_MESSAGES } from '../config/constants';

/**
 * UserManager
 * Handles all user-related business logic
 */
class UserManager {
  /**
   * Register a new user
   * @param {Object} userData - User registration data
   * @returns {Promise<Object>} Created user and token
   */
  async register(userData) {
    const { email, password, name, role, schoolId } = userData;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new Error(ERROR_MESSAGES.USER_ALREADY_EXISTS);
    }

    // Validate role-specific requirements
    if (role === ROLES.SCHOOL_ADMIN && !schoolId) {
      throw new Error('School ID is required for school administrators');
    }

    if (role === ROLES.SUPERADMIN && schoolId) {
      throw new Error('Superadmin cannot be assigned to a school');
    }

    // Create user
    const user = await User.create({
      email: email.toLowerCase(),
      password,
      name,
      role,
      schoolId: role === ROLES.SCHOOL_ADMIN ? schoolId : null,
    });

    // Generate token
    const token = this.generateToken(user);

    return {
      user: user.toSafeObject(),
      token,
      message: SUCCESS_MESSAGES.REGISTER_SUCCESS,
    };
  }

  /**
   * Login user
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} User data and token
   */
  async login(email, password) {
    // Find user and include password field
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      throw new Error(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // Check if user is active
    if (!user.isActive) {
      throw new Error('Account is deactivated. Please contact administrator.');
    }

    // Verify password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      throw new Error(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = this.generateToken(user);

    return {
      user: user.toSafeObject(),
      token,
      message: SUCCESS_MESSAGES.LOGIN_SUCCESS,
    };
  }

  /**
   * Generate JWT token for user
   * @param {Object} user - User object
   * @returns {string} JWT token
   */
  generateToken(user) {
    const payload = {
      id: user._id,
      email: user.email,
      role: user.role,
      schoolId: user.schoolId,
    };

    return sign(payload, jwtConfig.secret, getTokenOptions());
  }

  /**
   * Get user by ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User object
   */
  async getUserById(userId) {
    const user = await User.findById(userId).populate('schoolId', 'name code');

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    return user.toSafeObject();
  }

  /**
   * Get all users (superadmin only)
   * @param {Object} filters - Query filters
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Users list with pagination
   */
  async getAllUsers(filters = {}, options = {}) {
    const { page = 1, limit = 10, role, isActive, schoolId } = options;
    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive;
    if (schoolId) query.schoolId = schoolId;

    // Get users
    const users = await User.find(query)
      .populate('schoolId', 'name code')
      .select('-password')
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    return {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update user
   * @param {string} userId - User ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated user
   */
  async updateUser(userId, updateData) {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    // Prevent updating sensitive fields
    delete updateData.password; // Use separate method for password update
    delete updateData.email; // Email should not be changed
    delete updateData.role; // Role should not be changed without proper validation

    // Update user
    Object.assign(user, updateData);
    await user.save();

    return user.toSafeObject();
  }

  /**
   * Update user password
   * @param {string} userId - User ID
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Success message
   */
  async updatePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId).select('+password');

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    // Verify current password
    const isPasswordMatch = await user.comparePassword(currentPassword);
    if (!isPasswordMatch) {
      throw new Error('Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    await user.save();

    return {
      message: 'Password updated successfully',
    };
  }

  /**
   * Deactivate user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Updated user
   */
  async deactivateUser(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    user.isActive = false;
    await user.save();

    return {
      message: 'User deactivated successfully',
      user: user.toSafeObject(),
    };
  }

  /**
   * Activate user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Updated user
   */
  async activateUser(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    user.isActive = true;
    await user.save();

    return {
      message: 'User activated successfully',
      user: user.toSafeObject(),
    };
  }

  /**
   * Delete user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Success message
   */
  async deleteUser(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    await user.deleteOne();

    return {
      message: 'User deleted successfully',
    };
  }

  /**
   * Get users by school (for school admins)
   * @param {string} schoolId - School ID
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Users list
   */
  async getUsersBySchool(schoolId, options = {}) {
    const { page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const users = await User.find({ schoolId, role: ROLES.SCHOOL_ADMIN })
      .select('-password')
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments({ schoolId, role: ROLES.SCHOOL_ADMIN });

    return {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }
}

export default new UserManager();