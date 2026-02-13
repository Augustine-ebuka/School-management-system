const studentRepo = require('../../repositories/student.repository.js');
const errorUtils = require('../../utils/error.utils.js');

module.exports = class StudentManager {
  async list(filters = {}, options = {}) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;
      const query = {};
      if (filters.schoolId) query.schoolId = filters.schoolId;
      if (filters.classroomId) query.classroomId = filters.classroomId;
      if (filters.isActive !== undefined) query.isActive = filters.isActive;
      if (filters.enrollmentStatus) query.enrollmentStatus = filters.enrollmentStatus;
      if (filters.gender) query.gender = filters.gender;
      if (filters.search) {
        query.$or = [
          { studentId: new RegExp(filters.search, 'i') },
          { firstName: new RegExp(filters.search, 'i') },
          { lastName: new RegExp(filters.search, 'i') },
          { email: new RegExp(filters.search, 'i') },
        ];
      }
      const sort = {}; sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
      const items = await studentRepo.list(query, { limit, skip, sort });
      const total = await studentRepo.count(query);
      return { items, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) } };
    } catch (err) {
      return { error: 'Failed to fetch students' };
    }
  }

  async create(data = {}) {
    try {
      const student = await studentRepo.create(data);
      return { student };
    } catch (err) {
      if (err && err.name === 'ValidationError') {
        const f = errorUtils.formatValidation(err);
        return { error: f.message, details: f.details };
      }
      if (err && err.code === 11000) {
        const f = errorUtils.formatDuplicate(err);
        return { error: f.message, details: f.details };
      }
      return { error: 'Failed to create student' };
    }
  }

  async update(id, updateData) {
    try {
      const student = await studentRepo.getById(id);
      if (!student) return { error: 'Student not found' };
      await studentRepo.updateDoc(student, updateData);
      return { student };
    } catch (err) {
      if (err && err.name === 'ValidationError') {
        const f = errorUtils.formatValidation(err);
        return { error: f.message, details: f.details };
      }
      if (err && err.code === 11000) {
        const f = errorUtils.formatDuplicate(err);
        return { error: f.message, details: f.details };
      }
      return { error: 'Failed to update student' };
    }
  }

  async getById(id) {
    try {
      const student = await studentRepo.getById(id);
      if (!student) return { error: 'Student not found' };
      return { student };
    } catch (err) {
      return { error: 'Failed to fetch student' };
    }
  }
}
