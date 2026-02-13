const { Schema, model } = require('mongoose');

/**
 * Classroom Schema
 * Managed by school administrators
 */
const classroomSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Classroom name is required'],
      trim: true,
      minlength: [2, 'Classroom name must be at least 2 characters long'],
      maxlength: [100, 'Classroom name cannot exceed 100 characters'],
    },
    code: {
      type: String,
      required: [true, 'Classroom code is required'],
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{2,20}$/, 'Classroom code must be 2-20 alphanumeric characters'],
    },
    grade: {
      type: String,
      trim: true,
      // e.g., "Grade 1", "Grade 10", "Kindergarten"
    },
    section: {
      type: String,
      trim: true,
      // e.g., "A", "B", "C"
    },
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      required: [true, 'School ID is required'],
      index: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [100, 'Capacity cannot exceed 100'],
      default: 30,
    },
    currentEnrollment: {
      type: Number,
      default: 0,
      min: [0, 'Current enrollment cannot be negative'],
    },
    room: {
      building: {
        type: String,
        trim: true,
      },
      floor: {
        type: String,
        trim: true,
      },
      number: {
        type: String,
        trim: true,
      },
    },
    resources: {
      hasProjector: {
        type: Boolean,
        default: false,
      },
      hasSmartBoard: {
        type: Boolean,
        default: false,
      },
      hasComputers: {
        type: Boolean,
        default: false,
      },
      computerCount: {
        type: Number,
        min: [0, 'Computer count cannot be negative'],
        default: 0,
      },
      hasAC: {
        type: Boolean,
        default: false,
      },
      otherResources: [{
        type: String,
        trim: true,
      }],
    },
    schedule: {
      startTime: {
        type: String,
        // Format: "08:00 AM"
      },
      endTime: {
        type: String,
        // Format: "03:00 PM"
      },
      days: [{
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      }],
    },
    teacher: {
      name: {
        type: String,
        trim: true,
      },
      email: {
        type: String,
        lowercase: true,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    academicYear: {
      type: String,
      trim: true,
      // e.g., "2024-2025"
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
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

// Compound indexes for faster queries
classroomSchema.index({ schoolId: 1, code: 1 }, { unique: true }); // Unique code per school
classroomSchema.index({ schoolId: 1, isActive: 1 });
classroomSchema.index({ schoolId: 1, grade: 1, section: 1 });

// Virtual for students in this classroom
classroomSchema.virtual('students', {
  ref: 'Student',
  localField: '_id',
  foreignField: 'classroomId',
  count: true,
});

// Virtual to check if classroom is full
classroomSchema.virtual('isFull').get(function () {
  return this.currentEnrollment >= this.capacity;
});

// Virtual for available seats
classroomSchema.virtual('availableSeats').get(function () {
  return Math.max(0, this.capacity - this.currentEnrollment);
});

// Virtual for occupancy percentage
classroomSchema.virtual('occupancyRate').get(function () {
  if (this.capacity === 0) return 0;
  return Math.round((this.currentEnrollment / this.capacity) * 100);
});

// Virtual for room location
classroomSchema.virtual('roomLocation').get(function () {
  if (!this.room.building && !this.room.floor && !this.room.number) {
    return null;
  }
  const parts = [
    this.room.building && `Building ${this.room.building}`,
    this.room.floor && `Floor ${this.room.floor}`,
    this.room.number && `Room ${this.room.number}`,
  ].filter(Boolean);
  return parts.join(', ');
});

// Method to check if can enroll more students
classroomSchema.methods.canEnroll = function (count = 1) {
  return this.currentEnrollment + count <= this.capacity;
};

// Method to increment enrollment
classroomSchema.methods.incrementEnrollment = async function (count = 1) {
  if (!this.canEnroll(count)) {
    throw new Error('Classroom capacity exceeded');
  }
  this.currentEnrollment += count;
  return await this.save();
};

// Method to decrement enrollment
classroomSchema.methods.decrementEnrollment = async function (count = 1) {
  this.currentEnrollment = Math.max(0, this.currentEnrollment - count);
  return await this.save();
};

// Pre-save middleware to ensure code is uppercase
classroomSchema.pre('save', function (next) {
  if (this.isModified('code')) {
    this.code = this.code.toUpperCase();
  }
  
  // Ensure currentEnrollment doesn't exceed capacity
  if (this.currentEnrollment > this.capacity) {
    return next(new Error('Current enrollment cannot exceed capacity'));
  }
  
  next();
});

const Classroom = model('Classroom', classroomSchema);
module.exports = Classroom;
