const { Schema, model } = require('mongoose');

/**
 * School Schema
 * Managed by superadmins
 */
const schoolSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'School name is required'],
      trim: true,
      minlength: [2, 'School name must be at least 2 characters long'],
      maxlength: [200, 'School name cannot exceed 200 characters'],
    },
    code: {
      type: String,
      required: [true, 'School code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]{3,10}$/, 'School code must be 3-10 alphanumeric characters'],
    },
    address: {
      street: {
        type: String,
        trim: true,
      },
      city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
      },
      state: {
        type: String,
        trim: true,
      },
      country: {
        type: String,
        required: [true, 'Country is required'],
        trim: true,
      },
      postalCode: {
        type: String,
        trim: true,
      },
    },
    contactInfo: {
      email: {
        type: String,
        required: [true, 'Contact email is required'],
        lowercase: true,
        trim: true,
        match: [
          /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
          'Please provide a valid email address',
        ],
      },
      phone: {
        type: String,
        required: [true, 'Contact phone is required'],
        trim: true,
      },
      website: {
        type: String,
        trim: true,
      },
    },
    principal: {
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
    established: {
      type: Date,
    },
    type: {
      type: String,
      enum: ['public', 'private', 'charter', 'international', 'other'],
      default: 'public',
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    capacity: {
      type: Number,
      min: [1, 'Capacity must be at least 1'],
      default: 500,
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
schoolSchema.index({ code: 1 });
schoolSchema.index({ name: 1 });
schoolSchema.index({ isActive: 1 });
schoolSchema.index({ 'address.city': 1 });
schoolSchema.index({ 'address.country': 1 });

// Virtual for classrooms count
schoolSchema.virtual('classrooms', {
  ref: 'Classroom',
  localField: '_id',
  foreignField: 'schoolId',
  count: true,
});

// Virtual for students count
schoolSchema.virtual('students', {
  ref: 'Student',
  localField: '_id',
  foreignField: 'schoolId',
  count: true,
});

// Virtual for full address
schoolSchema.virtual('fullAddress').get(function () {
  const parts = [
    this.address.street,
    this.address.city,
    this.address.state,
    this.address.postalCode,
    this.address.country,
  ].filter(Boolean);
  return parts.join(', ');
});

// Method to get school summary
schoolSchema.methods.getSummary = function () {
  return {
    id: this._id,
    name: this.name,
    code: this.code,
    city: this.address.city,
    country: this.address.country,
    email: this.contactInfo.email,
    phone: this.contactInfo.phone,
    isActive: this.isActive,
  };
};

// Pre-save middleware to ensure code is uppercase
schoolSchema.pre('save', function (next) {
  if (this.isModified('code')) {
    this.code = this.code.toUpperCase();
  }
  next();
});

const School = model('School', schoolSchema);
module.exports = School;
