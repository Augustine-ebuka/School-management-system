const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/axion';
    await mongoose.connect(uri);
    console.log(`�  Mongoose connected to ${uri}`);

    mongoose.connection.on('error', (err) => {
      console.error('💾  Mongoose connection error:', err);
    });
    mongoose.connection.on('disconnected', () => {
      console.log('💾  Mongoose disconnected');
    });

    process.on('SIGINT', function () {
      mongoose.connection.close(function () {
        console.log('💾  Mongoose connection disconnected through app termination');
        process.exit(0);
      });
    });
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  }
};

module.exports = { connectDB };
