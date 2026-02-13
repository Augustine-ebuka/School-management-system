import mongoose from 'mongoose';
const { connect, connection } = mongoose;
mongoose.Promise = global.Promise;

export default ({ uri }) => {
  // database connection
  connect(uri);

  connection.on('connected', () => {
    console.log('💾  Mongoose default connection open to ' + uri);
  });

  connection.on('error', (err) => {
    console.log('💾  Mongoose default connection error: ' + err);
    console.log(
      '=> if using local mongodb: make sure that mongo server is running \n' +
      '=> if using online mongodb: check your internet connection \n'
    );
  });

  connection.on('disconnected', () => {
    console.log('💾  Mongoose default connection disconnected');
  });

  process.on('SIGINT', () => {
    connection.close(() => {
      console.log('💾  Mongoose default connection disconnected through app termination');
      process.exit(0);
    });
  });
};