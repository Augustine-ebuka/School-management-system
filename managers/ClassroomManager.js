import { Classroom, School, Student } from '../connect/models';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../config/constants';

/**
 * ClassroomManager
 * Handles all classroom-related business logic
 * School admins can only manage classrooms in their assigned school
 */
class ClassroomManager {
  /**
   * Create a new classroom
   * @param {Object} classroomData - Classroom data
   * @param {string} schoolId - School ID (from authenticated user)
   * @param {string} createdBy - User ID of creator
   * @returns {Promise<Object>} Created classroom
   */
  async createClassroom(classroomData, schoolId, createdBy) {
    const { name, code, grade, section, capacity, room, resources, schedule, teacher, academicYear, description } = classroomData;

    // Verify school exists
    const school = await School.findById(schoolId);
    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    // Check if classroom with same code exists in this school
    const existingClassroom = await Classroom.findOne({
      schoolId,
      code: code.toUpperCase(),
    });

    if (existingClassroom) {
      throw new Error('Classroom with this code already exists in the school');
    }

    // Create classroom
    const classroom = await Classroom.create({
      name,
      code: code.toUpperCase(),
      grade,
      section,
      schoolId,
      capacity,
      room,
      resources,
      schedule,
      teacher,
      academicYear,
      description,
      createdBy,
    });

    return {
      classroom,
      message: SUCCESS_MESSAGES.CLASSROOM_CREATED,
    };
  }

  /**
   * Get all classrooms (filtered by school for school admins)
   * @param {string} schoolId - School ID to filter by
   * @param {Object} filters - Additional filters
   * @param {Object} options - Pagination and sorting options
   * @returns {Promise<Object>} Classrooms list with pagination
   */
  async getAllClassrooms(schoolId, filters = {}, options = {}) {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
    const skip = (page - 1) * limit;

    // Build query
    const query = { schoolId };
    if (filters.isActive !== undefined) query.isActive = filters.isActive;
    if (filters.grade) query.grade = filters.grade;
    if (filters.section) query.section = filters.section;
    if (filters.academicYear) query.academicYear = filters.academicYear;
    if (filters.search) {
      query.$or = [{ name: new RegExp(filters.search, 'i') }, { code: new RegExp(filters.search, 'i') }];
    }

    // Sort configuration
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get classrooms
    const classrooms = await Classroom.find(query)
      .populate('schoolId', 'name code')
      .populate('createdBy', 'name email')
      .limit(limit)
      .skip(skip)
      .sort(sort);

    const total = await Classroom.countDocuments(query);

    return {
      classrooms,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get classroom by ID
   * @param {string} classroomId - Classroom ID
   * @param {string} schoolId - School ID (for authorization check)
   * @param {boolean} includeStudents - Include student list
   * @returns {Promise<Object>} Classroom object
   */
  async getClassroomById(classroomId, schoolId, includeStudents = false) {
    const classroom = await Classroom.findById(classroomId)
      .populate('schoolId', 'name code')
      .populate('createdBy', 'name email');

    if (!classroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    // Verify classroom belongs to the school
    if (classroom.schoolId._id.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // Include students if requested
    if (includeStudents) {
      const students = await Student.find({
        classroomId,
        isActive: true,
      }).select('studentId firstName lastName email enrollmentStatus');

      return {
        ...classroom.toObject(),
        students,
      };
    }

    return classroom;
  }

  /**
   * Update classroom
   * @param {string} classroomId - Classroom ID
   * @param {string} schoolId - School ID (for authorization check)
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated classroom
   */
  async updateClassroom(classroomId, schoolId, updateData) {
    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    // Verify classroom belongs to the school
    if (classroom.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // If updating code, check for duplicates in the same school
    if (updateData.code && updateData.code.toUpperCase() !== classroom.code) {
      const existingClassroom = await Classroom.findOne({
        schoolId,
        code: updateData.code.toUpperCase(),
        _id: { $ne: classroomId },
      });

      if (existingClassroom) {
        throw new Error('Classroom with this code already exists in the school');
      }
    }

    // If updating capacity, ensure it's not less than current enrollment
    if (updateData.capacity && updateData.capacity < classroom.currentEnrollment) {
      throw new Error(`Cannot reduce capacity below current enrollment (${classroom.currentEnrollment})`);
    }

    // Update classroom
    Object.assign(classroom, updateData);
    await classroom.save();

    return {
      classroom,
      message: SUCCESS_MESSAGES.CLASSROOM_UPDATED,
    };
  }

  /**
   * Delete classroom
   * @param {string} classroomId - Classroom ID
   * @param {string} schoolId - School ID (for authorization check)
   * @param {boolean} force - Force delete even if has students
   * @returns {Promise<Object>} Success message
   */
  async deleteClassroom(classroomId, schoolId, force = false) {
    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    // Verify classroom belongs to the school
    if (classroom.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // Check for students
    const studentCount = await Student.countDocuments({ classroomId });

    if (studentCount > 0 && !force) {
      throw new Error(`Cannot delete classroom. It has ${studentCount} student(s). Use force=true to unassign and delete.`);
    }

    // If force delete, unassign students from this classroom
    if (force && studentCount > 0) {
      await Student.updateMany({ classroomId }, { $unset: { classroomId: 1 } });
    }

    await classroom.deleteOne();

    return {
      message: SUCCESS_MESSAGES.CLASSROOM_DELETED,
      unassignedStudents: force ? studentCount : 0,
    };
  }

  /**
   * Get classroom statistics
   * @param {string} classroomId - Classroom ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Object>} Classroom statistics
   */
  async getClassroomStats(classroomId, schoolId) {
    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    // Verify classroom belongs to the school
    if (classroom.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // Get student statistics
    const totalStudents = await Student.countDocuments({ classroomId });
    const activeStudents = await Student.countDocuments({
      classroomId,
      enrollmentStatus: 'active',
      isActive: true,
    });

    // Gender distribution
    const genderStats = await Student.aggregate([
      { $match: { classroomId: classroom._id, isActive: true } },
      { $group: { _id: '$gender', count: { $sum: 1 } } },
    ]);

    return {
      classroom: {
        id: classroom._id,
        name: classroom.name,
        code: classroom.code,
        grade: classroom.grade,
        section: classroom.section,
      },
      capacity: {
        total: classroom.capacity,
        currentEnrollment: classroom.currentEnrollment,
        availableSeats: classroom.availableSeats,
        occupancyRate: classroom.occupancyRate,
        isFull: classroom.isFull,
      },
      students: {
        total: totalStudents,
        active: activeStudents,
        genderDistribution: genderStats,
      },
      resources: classroom.resources,
    };
  }

  /**
   * Assign student to classroom
   * @param {string} classroomId - Classroom ID
   * @param {string} studentId - Student ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Object>} Updated student and classroom
   */
  async assignStudent(classroomId, studentId, schoolId) {
    const classroom = await Classroom.findById(classroomId);
    const student = await Student.findById(studentId);

    if (!classroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    if (!student) {
      throw new Error(ERROR_MESSAGES.STUDENT_NOT_FOUND);
    }

    // Verify classroom belongs to the school
    if (classroom.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // Verify student belongs to the same school
    if (student.schoolId.toString() !== schoolId.toString()) {
      throw new Error('Student must belong to the same school');
    }

    // Check if classroom has capacity
    if (!classroom.canEnroll()) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_FULL);
    }

    // Check if student is already in a classroom
    if (student.classroomId) {
      // Decrement old classroom enrollment
      const oldClassroom = await Classroom.findById(student.classroomId);
      if (oldClassroom) {
        await oldClassroom.decrementEnrollment();
      }
    }

    // Assign student to classroom
    student.classroomId = classroomId;
    await student.save();

    // Increment classroom enrollment
    await classroom.incrementEnrollment();

    return {
      message: 'Student assigned to classroom successfully',
      student: student.getSummary(),
      classroom: {
        id: classroom._id,
        name: classroom.name,
        currentEnrollment: classroom.currentEnrollment,
        capacity: classroom.capacity,
      },
    };
  }

  /**
   * Remove student from classroom
   * @param {string} classroomId - Classroom ID
   * @param {string} studentId - Student ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Object>} Updated student and classroom
   */
  async removeStudent(classroomId, studentId, schoolId) {
    const classroom = await Classroom.findById(classroomId);
    const student = await Student.findById(studentId);

    if (!classroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    if (!student) {
      throw new Error(ERROR_MESSAGES.STUDENT_NOT_FOUND);
    }

    // Verify classroom belongs to the school
    if (classroom.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // Verify student is in this classroom
    if (!student.classroomId || student.classroomId.toString() !== classroomId.toString()) {
      throw new Error('Student is not in this classroom');
    }

    // Remove student from classroom
    student.classroomId = null;
    await student.save();

    // Decrement classroom enrollment
    await classroom.decrementEnrollment();

    return {
      message: 'Student removed from classroom successfully',
      student: student.getSummary(),
      classroom: {
        id: classroom._id,
        name: classroom.name,
        currentEnrollment: classroom.currentEnrollment,
        capacity: classroom.capacity,
      },
    };
  }

  /**
   * Get classrooms by grade
   * @param {string} schoolId - School ID
   * @param {string} grade - Grade level
   * @returns {Promise<Array>} Classrooms for the grade
   */
  async getClassroomsByGrade(schoolId, grade) {
    const classrooms = await Classroom.find({
      schoolId,
      grade,
      isActive: true,
    }).sort({ section: 1 });

    return classrooms;
  }
}

export default new ClassroomManager();