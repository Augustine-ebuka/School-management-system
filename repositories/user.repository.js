const User = require('../connect/models/Users.js');

module.exports = {
  findByEmail(email) {
    return User.findOne({ email: (email || '').toLowerCase() });
  },
  findByEmailWithPassword(email) {
    return User.findOne({ email: (email || '').toLowerCase() }).select('+password');
  },
  create(data) {
    const user = new User({
      email: (data.email || '').toLowerCase(),
      password: data.password,
      name: data.name,
      role: data.role,
      schoolId: data.role === 'school_admin' ? data.schoolId : undefined,
    });
    return user.save();
  },
  async updateLastLogin(userId) {
    return User.findByIdAndUpdate(userId, { lastLogin: new Date() }, { new: true });
  },
};
