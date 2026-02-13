const { Schema, model } = require('mongoose');
const { ENROLLMENT_STATUS } = require('../../config/constants.js');

/**
 * Student Schema
 * Managed by school administrators
 */
const studentSchema = new Schema(
  {
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{5,20}$/, 'Student ID must be 5-20 alphanumeric characters'],
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters long'],
      maxlength: [50, 'First name cannot exceed 50 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      minlength: [2, 'Last name must be at least 2 characters long'],
      maxlength: [50, 'Last name cannot exceed 50 characters'],
    },
    middleName: {
      type: String,
      trim: true,
      maxlength: [50, 'Middle name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
      sparse: true, // Allows null values while maintaining uniqueness for non-null
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
      validate: {
        validator: function (value) {
          return value < new Date();
        },
        message: 'Date of birth must be in the past',
      },
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
    },
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      required: [true, 'School ID is required'],
      index: true,
    },
    classroomId: {
      type: Schema.Types.ObjectId,
      ref: 'Classroom',
      index: true,
    },
    enrollmentStatus: {
      type: String,
      enum: {
        values: Object.values(ENROLLMENT_STATUS),
        message: 'Invalid enrollment status',
      },
      default: ENROLLMENT_STATUS.ACTIVE,
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
    },
    address: {
      street: {
        type: String,
        trim: true,
      },
      city: {
        type: String,
        trim: true,
      },
      state: {
        type: String,
        trim: true,
      },
      country: {
        type: String,
        trim: true,
      },
      postalCode: {
        type: String,
        trim: true,
      },
    },
    guardians: [
      {
        name: {
          type: String,
          required: [true, 'Guardian name is required'],
          trim: true,
        },
        relationship: {
          type: String,
          required: [true, 'Relationship is required'],
          enum: ['father', 'mother', 'guardian', 'other'],
        },
        phone: {
          type: String,
          required: [true, 'Guardian phone is required'],
          trim: true,
        },
        email: {
          type: String,
          lowercase: true,
          trim: true,
        },
        isPrimary: {
          type: Boolean,
          default: false,
        },
      },
    ],
    medicalInfo: {
      bloodGroup: {
        type: String,
        enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      },
      allergies: [{
        type: String,
        trim: true,
      }],
      medications: [{
        type: String,
        trim: true,
      }],
      conditions: [{
        type: String,
        trim: true,
      }],
      emergencyContact: {
        name: {
          type: String,
          trim: true,
        },
        phone: {
          type: String,
          trim: true,
        },
        relationship: {
          type: String,
          trim: true,
        },
      },
    },
    academicInfo: {
      grade: {
        type: String,
        trim: true,
      },
      previousSchool: {
        type: String,
        trim: true,
      },
      transferDate: {
        type: Date,
      },
    },
    documents: [
      {
        type: {
          type: String,
          required: true,
          enum: ['birth_certificate', 'photo', 'medical_record', 'transfer_certificate', 'other'],
        },
        url: {
          type: String,
          trim: true,
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for faster queries
studentSchema.index({ studentId: 1 });
studentSchema.index({ schoolId: 1, enrollmentStatus: 1 });
studentSchema.index({ schoolId: 1, classroomId: 1 });
studentSchema.index({ firstName: 1, lastName: 1 });
studentSchema.index({ email: 1 }, { sparse: true });

// Virtual for full name
studentSchema.virtual('fullName').get(function () {
  const parts = [this.firstName, this.middleName, this.lastName].filter(Boolean);
  return parts.join(' ');
});

// Virtual for age
studentSchema.virtual('age').get(function () {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Virtual for full address
studentSchema.virtual('fullAddress').get(function () {
  const parts = [
    this.address.street,
    this.address.city,
    this.address.state,
    this.address.postalCode,
    this.address.country,
  ].filter(Boolean);
  return parts.join(', ') || null;
});

// Virtual for primary guardian
studentSchema.virtual('primaryGuardian').get(function () {
  return this.guardians.find((g) => g.isPrimary) || this.guardians[0] || null;
});

// Method to check if student is active
studentSchema.methods.isEnrolled = function () {
  return this.enrollmentStatus === ENROLLMENT_STATUS.ACTIVE && this.isActive;
};

// Method to transfer student to another classroom
studentSchema.methods.transferToClassroom = async function (newClassroomId) {
  this.classroomId = newClassroomId;
  this.academicInfo.transferDate = new Date();
  return await this.save();
};

// Method to withdraw student
studentSchema.methods.withdraw = async function () {
  this.enrollmentStatus = ENROLLMENT_STATUS.INACTIVE;
  this.isActive = false;
  return await this.save();
};

// Method to get student summary
studentSchema.methods.getSummary = function () {
  return {
    id: this._id,
    studentId: this.studentId,
    fullName: this.fullName,
    email: this.email,
    age: this.age,
    grade: this.academicInfo.grade,
    schoolId: this.schoolId,
    classroomId: this.classroomId,
    enrollmentStatus: this.enrollmentStatus,
    isActive: this.isActive,
  };
};

// Pre-save middleware to ensure studentId is uppercase
studentSchema.pre('save', function (next) {
  if (this.isModified('studentId')) {
    this.studentId = this.studentId.toUpperCase();
  }
  
  // Ensure only one primary guardian
  if (this.guardians && this.guardians.length > 0) {
    const primaryCount = this.guardians.filter((g) => g.isPrimary).length;
    if (primaryCount > 1) {
      return next(new Error('Only one primary guardian is allowed'));
    }
  }
  
  next();
});

// Pre-save middleware to validate classroom belongs to same school
studentSchema.pre('save', async function (next) {
  if (this.isModified('classroomId') && this.classroomId) {
    const Classroom = model('Classroom');
    const classroom = await Classroom.findById(this.classroomId);
    
    if (!classroom) {
      return next(new Error('Classroom not found'));
    }
    
    if (classroom.schoolId.toString() !== this.schoolId.toString()) {
      return next(new Error('Classroom must belong to the same school'));
    }
  }
  next();
});

const Student = model('Student', studentSchema);
module.exports = Student;
