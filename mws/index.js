const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { jwtConfig, getVerifyOptions } = require('../config/jwt.js');
const mongoose = require('mongoose');

const apiLimiter = rateLimit({
  windowMs: (parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000),
  max: (parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100),
  standardHeaders: true,
  legacyHeaders: false,
});

const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
  });
};

const errorHandler = (err, req, res, next) => {
  if (err && err.name === 'ValidationError') {
    const details = Object.keys(err.errors || {}).map((key) => ({
      field: key,
      message: err.errors[key].message,
    }));
    return res.status(422).json({
      success: false,
      message: 'Validation error',
      details,
    });
  }
  if (err && err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier',
      details: [{ field: err.path, message: 'Invalid format' }],
    });
  }
  if (err && err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    return res.status(409).json({
      success: false,
      message: 'Duplicate key',
      details: fields.map((f) => ({ field: f, message: `Duplicate value: ${err.keyValue[f]}` })),
    });
  }
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};

module.exports = { apiLimiter, notFound, errorHandler };
const authenticate = async (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    const parts = auth.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const token = parts[1];
    const payload = jwt.verify(token, jwtConfig.secret, getVerifyOptions());
    const User = mongoose.model('User');
    const user = await User.findById(payload.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
};

const authorize = (roles = []) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  if (Array.isArray(roles) && roles.length > 0 && !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }
  next();
};

module.exports.authenticate = authenticate;
module.exports.authorize = authorize;
