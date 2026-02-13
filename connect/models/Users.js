const { Schema, model } = require('mongoose');
const { genSalt, hash, compare } = require('bcryptjs');
const ROLES = { SUPERADMIN: 'superadmin', SCHOOL_ADMIN: 'school_admin' };

/**
 * User Schema
 * Handles authentication and role-based access control
 */
const userSchema = new Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Don't return password by default in queries
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    role: {
      type: String,
      enum: {
        values: Object.values(ROLES),
        message: 'Role must be either superadmin or school_admin',
      },
      required: [true, 'Role is required'],
    },
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      // Required only for school_admin role
      required: function () {
        return this.role === ROLES.SCHOOL_ADMIN;
      },
      // Must be null for superadmin
      validate: {
        validator: function (value) {
          if (this.role === ROLES.SUPERADMIN && value) {
            return false;
          }
          return true;
        },
        message: 'Superadmin cannot be assigned to a school',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Keep explicit indexes for non-unique fields
userSchema.index({ role: 1 });
userSchema.index({ schoolId: 1 });

/**
 * Pre-save middleware to hash password
 */
userSchema.pre('save', async function (next) {
  // Only hash password if it has been modified (or is new)
  if (!this.isModified('password')) {
    return next();
  }

  try {
    // Generate salt and hash password
    const salt = await genSalt(10);
    this.password = await hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Method to compare password for login
 * @param {string} enteredPassword - Password to compare
 * @returns {Promise<boolean>} - True if passwords match
 */
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await compare(enteredPassword, this.password);
};

/**
 * Method to check if user is superadmin
 * @returns {boolean}
 */
userSchema.methods.isSuperAdmin = function () {
  return this.role === ROLES.SUPERADMIN;
};

/**
 * Method to check if user is school admin
 * @returns {boolean}
 */
userSchema.methods.isSchoolAdmin = function () {
  return this.role === ROLES.SCHOOL_ADMIN;
};

/**
 * Method to get user's safe data (without password)
 * @returns {Object}
 */
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

// Virtual for user's full profile
userSchema.virtual('profile').get(function () {
  return {
    id: this._id,
    email: this.email,
    name: this.name,
    role: this.role,
    schoolId: this.schoolId,
    isActive: this.isActive,
  };
});

const User = model('User', userSchema);

module.exports = User;
