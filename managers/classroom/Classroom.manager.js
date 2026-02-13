const classroomRepo = require('../../repositories/classroom.repository.js');
const errorUtils = require('../../utils/error.utils.js');

module.exports = class ClassroomManager {
  async list(filters = {}, options = {}) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;
      const query = {};
      if (filters.schoolId) query.schoolId = filters.schoolId;
      if (filters.isActive !== undefined) query.isActive = filters.isActive;
      if (filters.grade) query.grade = new RegExp(filters.grade, 'i');
      if (filters.section) query.section = new RegExp(filters.section, 'i');
      if (filters.search) {
        query.$or = [{ name: new RegExp(filters.search, 'i') }, { code: new RegExp(filters.search, 'i') }];
      }
      const sort = {}; sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
      const items = await classroomRepo.list(query, { limit, skip, sort });
      const total = await classroomRepo.count(query);
      return { items, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) } };
    } catch (err) {
      return { error: 'Failed to fetch classrooms' };
    }
  }

  async create(data = {}) {
    try {
      const classroom = await classroomRepo.create(data);
      return { classroom };
    } catch (err) {
      if (err && err.name === 'ValidationError') {
        const f = errorUtils.formatValidation(err);
        return { error: f.message, details: f.details };
      }
      if (err && err.code === 11000) {
        const f = errorUtils.formatDuplicate(err);
        return { error: f.message, details: f.details };
      }
      return { error: 'Failed to create classroom' };
    }
  }

  async update(id, updateData) {
    try {
      const classroom = await classroomRepo.getById(id);
      if (!classroom) return { error: 'Classroom not found' };
      await classroomRepo.updateDoc(classroom, updateData);
      return { classroom };
    } catch (err) {
      if (err && err.name === 'ValidationError') {
        const f = errorUtils.formatValidation(err);
        return { error: f.message, details: f.details };
      }
      if (err && err.code === 11000) {
        const f = errorUtils.formatDuplicate(err);
        return { error: f.message, details: f.details };
      }
      return { error: 'Failed to update classroom' };
    }
  }

  async enroll(id, count = 1) {
    try {
      const classroom = await classroomRepo.getById(id);
      if (!classroom) return { error: 'Classroom not found' };
      if (!classroom.canEnroll(count)) return { error: 'Classroom capacity exceeded' };
      await classroom.incrementEnrollment(count);
      return { classroom };
    } catch (err) {
      return { error: 'Failed to enroll' };
    }
  }

  async unenroll(id, count = 1) {
    try {
      const classroom = await classroomRepo.getById(id);
      if (!classroom) return { error: 'Classroom not found' };
      await classroom.decrementEnrollment(count);
      return { classroom };
    } catch (err) {
      return { error: 'Failed to unenroll' };
    }
  }
}
