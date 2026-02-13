import { School, Classroom, Student } from '../connect/models';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../config/constants';

/**
 * SchoolManager
 * Handles all school-related business logic
 * Only accessible by superadmins
 */
class SchoolManager {
  /**
   * Create a new school
   * @param {Object} schoolData - School data
   * @param {string} createdBy - User ID of creator (superadmin)
   * @returns {Promise<Object>} Created school
   */
  async createSchool(schoolData, createdBy) {
    const { name, code, address, contactInfo, principal, established, type, description, capacity } = schoolData;

    // Check if school with same code already exists
    const existingSchool = await School.findOne({ code: code.toUpperCase() });
    if (existingSchool) {
      throw new Error('School with this code already exists');
    }

    // Create school
    const school = await School.create({
      name,
      code: code.toUpperCase(),
      address,
      contactInfo,
      principal,
      established,
      type,
      description,
      capacity,
      createdBy,
    });

    return {
      school,
      message: SUCCESS_MESSAGES.SCHOOL_CREATED,
    };
  }

  /**
   * Get all schools
   * @param {Object} filters - Query filters
   * @param {Object} options - Pagination and sorting options
   * @returns {Promise<Object>} Schools list with pagination
   */
  async getAllSchools(filters = {}, options = {}) {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    if (filters.isActive !== undefined) query.isActive = filters.isActive;
    if (filters.type) query.type = filters.type;
    if (filters.city) query['address.city'] = new RegExp(filters.city, 'i');
    if (filters.country) query['address.country'] = new RegExp(filters.country, 'i');
    if (filters.search) {
      query.$or = [
        { name: new RegExp(filters.search, 'i') },
        { code: new RegExp(filters.search, 'i') },
      ];
    }

    // Sort configuration
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get schools
    const schools = await School.find(query)
      .populate('createdBy', 'name email')
      .limit(limit)
      .skip(skip)
      .sort(sort);

    const total = await School.countDocuments(query);

    return {
      schools,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get school by ID
   * @param {string} schoolId - School ID
   * @param {boolean} includeStats - Include statistics
   * @returns {Promise<Object>} School object
   */
  async getSchoolById(schoolId, includeStats = false) {
    let query = School.findById(schoolId).populate('createdBy', 'name email');

    if (includeStats) {
      query = query.populate('classrooms').populate('students');
    }

    const school = await query;

    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    // If stats requested, add additional statistics
    if (includeStats) {
      const classroomCount = await Classroom.countDocuments({ schoolId, isActive: true });
      const studentCount = await Student.countDocuments({ schoolId, isActive: true });

      return {
        ...school.toObject(),
        statistics: {
          totalClassrooms: classroomCount,
          totalStudents: studentCount,
          capacityUtilization: school.capacity > 0 ? Math.round((studentCount / school.capacity) * 100) : 0,
        },
      };
    }

    return school;
  }

  /**
   * Update school
   * @param {string} schoolId - School ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated school
   */
  async updateSchool(schoolId, updateData) {
    const school = await School.findById(schoolId);

    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    // If updating code, check for duplicates
    if (updateData.code && updateData.code.toUpperCase() !== school.code) {
      const existingSchool = await School.findOne({ code: updateData.code.toUpperCase() });
      if (existingSchool) {
        throw new Error('School with this code already exists');
      }
    }

    // Update school
    Object.assign(school, updateData);
    await school.save();

    return {
      school,
      message: SUCCESS_MESSAGES.SCHOOL_UPDATED,
    };
  }

  /**
   * Delete school
   * @param {string} schoolId - School ID
   * @param {boolean} force - Force delete even if has dependencies
   * @returns {Promise<Object>} Success message
   */
  async deleteSchool(schoolId, force = false) {
    const school = await School.findById(schoolId);

    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    // Check for dependencies
    const classroomCount = await Classroom.countDocuments({ schoolId });
    const studentCount = await Student.countDocuments({ schoolId });

    if ((classroomCount > 0 || studentCount > 0) && !force) {
      throw new Error(
        `Cannot delete school. It has ${classroomCount} classroom(s) and ${studentCount} student(s). Use force=true to delete anyway.`
      );
    }

    // If force delete, remove all dependencies
    if (force) {
      await Classroom.deleteMany({ schoolId });
      await Student.deleteMany({ schoolId });
    }

    await school.deleteOne();

    return {
      message: SUCCESS_MESSAGES.SCHOOL_DELETED,
      deletedDependencies: force
        ? {
            classrooms: classroomCount,
            students: studentCount,
          }
        : null,
    };
  }

  /**
   * Activate school
   * @param {string} schoolId - School ID
   * @returns {Promise<Object>} Updated school
   */
  async activateSchool(schoolId) {
    const school = await School.findById(schoolId);

    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    school.isActive = true;
    await school.save();

    return {
      school,
      message: 'School activated successfully',
    };
  }

  /**
   * Deactivate school
   * @param {string} schoolId - School ID
   * @returns {Promise<Object>} Updated school
   */
  async deactivateSchool(schoolId) {
    const school = await School.findById(schoolId);

    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    school.isActive = false;
    await school.save();

    return {
      school,
      message: 'School deactivated successfully',
    };
  }

  /**
   * Get school statistics
   * @param {string} schoolId - School ID
   * @returns {Promise<Object>} School statistics
   */
  async getSchoolStats(schoolId) {
    const school = await School.findById(schoolId);

    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    // Get counts
    const totalClassrooms = await Classroom.countDocuments({ schoolId });
    const activeClassrooms = await Classroom.countDocuments({ schoolId, isActive: true });
    const totalStudents = await Student.countDocuments({ schoolId });
    const activeStudents = await Student.countDocuments({ schoolId, enrollmentStatus: 'active', isActive: true });

    // Get classroom capacity statistics
    const classrooms = await Classroom.find({ schoolId, isActive: true });
    const totalClassroomCapacity = classrooms.reduce((sum, c) => sum + c.capacity, 0);
    const totalEnrollment = classrooms.reduce((sum, c) => sum + c.currentEnrollment, 0);

    return {
      school: school.getSummary(),
      statistics: {
        classrooms: {
          total: totalClassrooms,
          active: activeClassrooms,
          totalCapacity: totalClassroomCapacity,
          currentEnrollment: totalEnrollment,
          utilizationRate: totalClassroomCapacity > 0 ? Math.round((totalEnrollment / totalClassroomCapacity) * 100) : 0,
        },
        students: {
          total: totalStudents,
          active: activeStudents,
        },
        school: {
          capacity: school.capacity,
          currentEnrollment: activeStudents,
          capacityUtilization: school.capacity > 0 ? Math.round((activeStudents / school.capacity) * 100) : 0,
          availableCapacity: Math.max(0, school.capacity - activeStudents),
        },
      },
    };
  }

  /**
   * Search schools
   * @param {string} searchTerm - Search term
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Search results
   */
  async searchSchools(searchTerm, options = {}) {
    const { page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const searchRegex = new RegExp(searchTerm, 'i');
    const query = {
      $or: [{ name: searchRegex }, { code: searchRegex }, { 'address.city': searchRegex }, { 'address.country': searchRegex }],
    };

    const schools = await School.find(query).limit(limit).skip(skip).sort({ name: 1 });

    const total = await School.countDocuments(query);

    return {
      schools,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
      searchTerm,
    };
  }
}

export default new SchoolManager();