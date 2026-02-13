import { Student, School, Classroom } from '../connect/models';
import { ERROR_MESSAGES, SUCCESS_MESSAGES, ENROLLMENT_STATUS } from '../config/constants';

/**
 * StudentManager
 * Handles all student-related business logic
 * School admins can only manage students in their assigned school
 */
class StudentManager {
  /**
   * Create/Enroll a new student
   * @param {Object} studentData - Student data
   * @param {string} schoolId - School ID (from authenticated user)
   * @param {string} createdBy - User ID of creator
   * @returns {Promise<Object>} Created student
   */
  async createStudent(studentData, schoolId, createdBy) {
    const {
      studentId,
      firstName,
      lastName,
      middleName,
      email,
      dateOfBirth,
      gender,
      classroomId,
      address,
      guardians,
      medicalInfo,
      academicInfo,
      notes,
    } = studentData;

    // Verify school exists
    const school = await School.findById(schoolId);
    if (!school) {
      throw new Error(ERROR_MESSAGES.SCHOOL_NOT_FOUND);
    }

    // Check if student ID already exists
    const existingStudent = await Student.findOne({
      studentId: studentId.toUpperCase(),
    });

    if (existingStudent) {
      throw new Error('Student with this ID already exists');
    }

    // If classroomId provided, verify it exists and belongs to the same school
    if (classroomId) {
      const classroom = await Classroom.findById(classroomId);
      if (!classroom) {
        throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
      }
      if (classroom.schoolId.toString() !== schoolId.toString()) {
        throw new Error('Classroom must belong to the same school');
      }
      // Check if classroom has capacity
      if (!classroom.canEnroll()) {
        throw new Error(ERROR_MESSAGES.CLASSROOM_FULL);
      }
    }

    // Create student
    const student = await Student.create({
      studentId: studentId.toUpperCase(),
      firstName,
      lastName,
      middleName,
      email,
      dateOfBirth,
      gender,
      schoolId,
      classroomId,
      address,
      guardians,
      medicalInfo,
      academicInfo,
      notes,
      enrollmentStatus: ENROLLMENT_STATUS.ACTIVE,
      enrollmentDate: new Date(),
      createdBy,
    });

    // If assigned to classroom, increment enrollment count
    if (classroomId) {
      const classroom = await Classroom.findById(classroomId);
      await classroom.incrementEnrollment();
    }

    return {
      student,
      message: SUCCESS_MESSAGES.STUDENT_CREATED,
    };
  }

  /**
   * Get all students (filtered by school for school admins)
   * @param {string} schoolId - School ID to filter by
   * @param {Object} filters - Additional filters
   * @param {Object} options - Pagination and sorting options
   * @returns {Promise<Object>} Students list with pagination
   */
  async getAllStudents(schoolId, filters = {}, options = {}) {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
    const skip = (page - 1) * limit;

    // Build query
    const query = { schoolId };
    if (filters.isActive !== undefined) query.isActive = filters.isActive;
    if (filters.enrollmentStatus) query.enrollmentStatus = filters.enrollmentStatus;
    if (filters.classroomId) query.classroomId = filters.classroomId;
    if (filters.gender) query.gender = filters.gender;
    if (filters.grade) query['academicInfo.grade'] = filters.grade;
    if (filters.search) {
      query.$or = [
        { studentId: new RegExp(filters.search, 'i') },
        { firstName: new RegExp(filters.search, 'i') },
        { lastName: new RegExp(filters.search, 'i') },
        { email: new RegExp(filters.search, 'i') },
      ];
    }

    // Sort configuration
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get students
    const students = await Student.find(query)
      .populate('schoolId', 'name code')
      .populate('classroomId', 'name code grade section')
      .populate('createdBy', 'name email')
      .limit(limit)
      .skip(skip)
      .sort(sort);

    const total = await Student.countDocuments(query);

    return {
      students,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get student by ID
   * @param {string} studentId - Student ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Object>} Student object
   */
  async getStudentById(studentId, schoolId) {
    const student = await Student.findById(studentId)
      .populate('schoolId', 'name code')
      .populate('classroomId', 'name code grade section capacity currentEnrollment')
      .populate('createdBy', 'name email');

    if (!student) {
      throw new Error(ERROR_MESSAGES.STUDENT_NOT_FOUND);
    }

    // Verify student belongs to the school
    if (student.schoolId._id.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    return student;
  }

  /**
   * Update student
   * @param {string} studentId - Student ID
   * @param {string} schoolId - School ID (for authorization check)
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated student
   */
  async updateStudent(studentId, schoolId, updateData) {
    const student = await Student.findById(studentId);

    if (!student) {
      throw new Error(ERROR_MESSAGES.STUDENT_NOT_FOUND);
    }

    // Verify student belongs to the school
    if (student.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // Prevent updating certain fields
    delete updateData.studentId; // Student ID should not be changed
    delete updateData.schoolId; // School should not be changed
    delete updateData.createdBy; // Creator should not be changed

    // Update student
    Object.assign(student, updateData);
    await student.save();

    return {
      student,
      message: SUCCESS_MESSAGES.STUDENT_UPDATED,
    };
  }

  /**
   * Delete student
   * @param {string} studentId - Student ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Object>} Success message
   */
  async deleteStudent(studentId, schoolId) {
    const student = await Student.findById(studentId);

    if (!student) {
      throw new Error(ERROR_MESSAGES.STUDENT_NOT_FOUND);
    }

    // Verify student belongs to the school
    if (student.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // If student is in a classroom, decrement enrollment
    if (student.classroomId) {
      const classroom = await Classroom.findById(student.classroomId);
      if (classroom) {
        await classroom.decrementEnrollment();
      }
    }

    await student.deleteOne();

    return {
      message: SUCCESS_MESSAGES.STUDENT_DELETED,
    };
  }

  /**
   * Transfer student to another classroom
   * @param {string} studentId - Student ID
   * @param {string} newClassroomId - New classroom ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Object>} Updated student
   */
  async transferStudent(studentId, newClassroomId, schoolId) {
    const student = await Student.findById(studentId);

    if (!student) {
      throw new Error(ERROR_MESSAGES.STUDENT_NOT_FOUND);
    }

    // Verify student belongs to the school
    if (student.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // Verify new classroom exists and belongs to the same school
    const newClassroom = await Classroom.findById(newClassroomId);
    if (!newClassroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    if (newClassroom.schoolId.toString() !== schoolId.toString()) {
      throw new Error('New classroom must belong to the same school');
    }

    // Check if new classroom has capacity
    if (!newClassroom.canEnroll()) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_FULL);
    }

    // If student is currently in a classroom, decrement its enrollment
    if (student.classroomId) {
      const oldClassroom = await Classroom.findById(student.classroomId);
      if (oldClassroom) {
        await oldClassroom.decrementEnrollment();
      }
    }

    // Transfer student
    await student.transferToClassroom(newClassroomId);

    // Increment new classroom enrollment
    await newClassroom.incrementEnrollment();

    return {
      student,
      message: SUCCESS_MESSAGES.STUDENT_TRANSFERRED,
    };
  }

  /**
   * Withdraw student
   * @param {string} studentId - Student ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Object>} Updated student
   */
  async withdrawStudent(studentId, schoolId) {
    const student = await Student.findById(studentId);

    if (!student) {
      throw new Error(ERROR_MESSAGES.STUDENT_NOT_FOUND);
    }

    // Verify student belongs to the school
    if (student.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    // If student is in a classroom, decrement enrollment
    if (student.classroomId) {
      const classroom = await Classroom.findById(student.classroomId);
      if (classroom) {
        await classroom.decrementEnrollment();
      }
    }

    // Withdraw student
    await student.withdraw();

    return {
      student,
      message: 'Student withdrawn successfully',
    };
  }

  /**
   * Get student statistics
   * @param {string} schoolId - School ID
   * @returns {Promise<Object>} Student statistics
   */
  async getStudentStats(schoolId) {
    const totalStudents = await Student.countDocuments({ schoolId });
    const activeStudents = await Student.countDocuments({
      schoolId,
      enrollmentStatus: ENROLLMENT_STATUS.ACTIVE,
      isActive: true,
    });

    // Enrollment status distribution
    const enrollmentStats = await Student.aggregate([
      { $match: { schoolId: schoolId } },
      { $group: { _id: '$enrollmentStatus', count: { $sum: 1 } } },
    ]);

    // Gender distribution
    const genderStats = await Student.aggregate([
      { $match: { schoolId: schoolId, isActive: true } },
      { $group: { _id: '$gender', count: { $sum: 1 } } },
    ]);

    // Grade distribution
    const gradeStats = await Student.aggregate([
      { $match: { schoolId: schoolId, isActive: true } },
      { $group: { _id: '$academicInfo.grade', count: { $sum: 1 } } },
    ]);

    // Students by classroom
    const classroomStats = await Student.aggregate([
      { $match: { schoolId: schoolId, isActive: true, classroomId: { $ne: null } } },
      { $group: { _id: '$classroomId', count: { $sum: 1 } } },
    ]);

    const unassignedStudents = await Student.countDocuments({
      schoolId,
      isActive: true,
      classroomId: null,
    });

    return {
      total: totalStudents,
      active: activeStudents,
      enrollmentDistribution: enrollmentStats,
      genderDistribution: genderStats,
      gradeDistribution: gradeStats,
      classroomDistribution: {
        assigned: classroomStats.length,
        unassigned: unassignedStudents,
      },
    };
  }

  /**
   * Get students by classroom
   * @param {string} classroomId - Classroom ID
   * @param {string} schoolId - School ID (for authorization check)
   * @returns {Promise<Array>} Students in the classroom
   */
  async getStudentsByClassroom(classroomId, schoolId) {
    // Verify classroom belongs to the school
    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      throw new Error(ERROR_MESSAGES.CLASSROOM_NOT_FOUND);
    }

    if (classroom.schoolId.toString() !== schoolId.toString()) {
      throw new Error(ERROR_MESSAGES.FORBIDDEN);
    }

    const students = await Student.find({
      classroomId,
      isActive: true,
    })
      .select('studentId firstName lastName email dateOfBirth gender enrollmentStatus')
      .sort({ lastName: 1, firstName: 1 });

    return students;
  }

  /**
   * Search students
   * @param {string} searchTerm - Search term
   * @param {string} schoolId - School ID (for authorization check)
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Search results
   */
  async searchStudents(searchTerm, schoolId, options = {}) {
    const { page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const searchRegex = new RegExp(searchTerm, 'i');
    const query = {
      schoolId,
      $or: [{ studentId: searchRegex }, { firstName: searchRegex }, { lastName: searchRegex }, { email: searchRegex }],
    };

    const students = await Student.find(query)
      .populate('classroomId', 'name code')
      .limit(limit)
      .skip(skip)
      .sort({ lastName: 1, firstName: 1 });

    const total = await Student.countDocuments(query);

    return {
      students,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
      searchTerm,
    };
  }

  /**
   * Bulk enroll students
   * @param {Array} studentsData - Array of student data
   * @param {string} schoolId - School ID
   * @param {string} createdBy - User ID of creator
   * @returns {Promise<Object>} Enrollment results
   */
  async bulkEnrollStudents(studentsData, schoolId, createdBy) {
    const results = {
      successful: [],
      failed: [],
    };

    for (const studentData of studentsData) {
      try {
        const result = await this.createStudent(studentData, schoolId, createdBy);
        results.successful.push({
          studentId: studentData.studentId,
          student: result.student,
        });
      } catch (error) {
        results.failed.push({
          studentId: studentData.studentId,
          error: error.message,
        });
      }
    }

    return {
      results,
      summary: {
        total: studentsData.length,
        successful: results.successful.length,
        failed: results.failed.length,
      },
    };
  }
}

export default new StudentManager();