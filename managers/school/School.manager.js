const schoolRepo = require('../../repositories/school.repository.js');
const classroomRepo = require('../../repositories/classroom.repository.js');
const studentRepo = require('../../repositories/student.repository.js');
const errorUtils = require('../../utils/error.utils.js');

module.exports = class SchoolManager {
  async create(data = {}) {
    try {
      const existing = await schoolRepo.findByCode(data.code);
      if (existing) return { error: 'School with this code already exists' };
      const school = await schoolRepo.create(data);
      return { school };
    } catch (err) {
      if (err && err.name === 'ValidationError') {
        const f = errorUtils.formatValidation(err);
        return { error: f.message, details: f.details };
      }
      if (err && err.code === 11000) {
        const f = errorUtils.formatDuplicate(err);
        return { error: f.message, details: f.details };
      }
      return { error: 'Failed to create school' };
    }
  }

  async list(filters = {}, options = {}) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;
      const query = {};
      if (filters.isActive !== undefined) query.isActive = filters.isActive;
      if (filters.type) query.type = filters.type;
      if (filters.city) query['address.city'] = new RegExp(filters.city, 'i');
      if (filters.country) query['address.country'] = new RegExp(filters.country, 'i');
      if (filters.search) {
        query.$or = [{ name: new RegExp(filters.search, 'i') }, { code: new RegExp(filters.search, 'i') }];
      }
      const sort = {}; sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
      const schools = await schoolRepo.list(query, { limit, skip, sort });
      const total = await schoolRepo.count(query);
      return {
        items: schools,
        pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) }
      };
    } catch (err) {
      return { error: 'Failed to fetch schools' };
    }
  }

  async getById(id, includeStats = false) {
    try {
      const school = includeStats ? await schoolRepo.getWithStats(id) : await schoolRepo.getById(id);
      if (!school) return { error: 'School not found' };
      return { school };
    } catch (err) {
      return { error: 'Failed to fetch school' };
    }
  }

  async update(id, updateData) {
    try {
      const school = await schoolRepo.getById(id);
      if (!school) return { error: 'School not found' };
      if (updateData.code && updateData.code.toUpperCase() !== school.code) {
        const existingSchool = await schoolRepo.findByCode(updateData.code);
        if (existingSchool) return { error: 'School with this code already exists' };
        updateData.code = updateData.code.toUpperCase();
      }
      await schoolRepo.updateDoc(school, updateData);
      return { school };
    } catch (err) {
      if (err && err.name === 'ValidationError') {
        const f = errorUtils.formatValidation(err);
        return { error: f.message, details: f.details };
      }
      if (err && err.code === 11000) {
        const f = errorUtils.formatDuplicate(err);
        return { error: f.message, details: f.details };
      }
      return { error: 'Failed to update school' };
    }
  }

  async delete(id, force = false) {
    try {
      const school = await schoolRepo.getById(id);
      if (!school) return { error: 'School not found' };
      const classroomCount = await classroomRepo.countBySchool(id);
      const studentCount = await studentRepo.countBySchool(id);
      if ((classroomCount > 0 || studentCount > 0) && !force) {
        return { error: `Cannot delete school. It has ${classroomCount} classroom(s) and ${studentCount} student(s). Use force=true to delete anyway.` };
      }
      if (force) {
        await classroomRepo.deleteBySchool(id);
        await studentRepo.deleteBySchool(id);
      }
      await schoolRepo.deleteById(id);
      return { deleted: true, deletedDependencies: force ? { classrooms: classroomCount, students: studentCount } : null };
    } catch (err) {
      return { error: 'Failed to delete school' };
    }
  }
}

