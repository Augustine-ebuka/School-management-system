const userRepo = require('../../repositories/user.repository.js');
const jwt = require('jsonwebtoken');
const { jwtConfig, getTokenOptions } = require('../../config/jwt.js');
const errorUtils = require('../../utils/error.utils.js');

module.exports = class UserManager {
  constructor({ config } = {}) {
    this.config = config || {};
  }

  async createUser({ email, password, name, role, schoolId }) {
    try {
      if (!email || !password || !name || !role) {
        return { error: 'email, password, name, role are required' };
      }

      const validRoles = ['superadmin', 'school_admin'];
      if (!validRoles.includes(role)) {
        return { error: 'Invalid role' };
      }

      if (role === 'school_admin' && !schoolId) {
        return { error: 'schoolId is required for school_admin' };
      }

      if (role === 'superadmin' && schoolId) {
        return { error: 'superadmin cannot be assigned to a school' };
      }

      const existing = await userRepo.findByEmail(email);
      if (existing) {
        return { error: 'Email already registered' };
      }

      const user = await userRepo.create({ email, password, name, role, schoolId });

      return { user: user.profile };
    } catch (err) {
      if (err && err.name === 'ValidationError') {
        const f = errorUtils.formatValidation(err);
        return { error: f.message, details: f.details };
      }
      if (err && err.code === 11000) {
        const f = errorUtils.formatDuplicate(err);
        return { error: f.message, details: f.details };
      }
      return { error: 'Failed to create user' };
    }
  }

  async login({ email, password }) {
    try {
      if (!email || !password) {
        return { error: 'email and password are required' };
      }

      const user = await userRepo.findByEmailWithPassword(email);
      if (!user) {
        return { error: 'Invalid email or password' };
      }
      if (!user.isActive) {
        return { error: 'Account is deactivated' };
      }
      const ok = await user.comparePassword(password);
      if (!ok) {
        return { error: 'Invalid email or password' };
      }

      await userRepo.updateLastLogin(user._id);
      const token = jwt.sign({ id: user._id, role: user.role }, jwtConfig.secret, getTokenOptions());
      return { token, user: user.profile };
    } catch (err) {
      return { error: 'Login failed' };
    }
  }
}
