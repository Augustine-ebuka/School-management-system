# School Management System API

A RESTful API for managing schools, classrooms, and students with role-based access control.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. **Install Dependencies**
```bash
npm install
```

2. **Set Up Environment Variables**

The `.env` file is already created. Update these values if needed:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/school-management
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production_minimum_32_characters_long
JWT_EXPIRE=7d
```

3. **Start MongoDB**

Make sure MongoDB is running:
```bash
# If using local MongoDB
mongod

# Or if using MongoDB as a service
sudo systemctl start mongod
```

4. **Start the Server**

**Development Mode (with auto-reload):**
```bash
npm run dev
```

**Production Mode:**
```bash
npm start
```

You should see:
```
================================
🚀 SERVER STARTED SUCCESSFULLY
================================
Environment: development
Server running on port: 5000
Server URL: http://localhost:5000
Health Check: http://localhost:5000/health
API Base URL: http://localhost:5000/api
================================
```

## 🧪 Testing the API

### 1. Health Check
```bash
curl http://localhost:5000/health
```

Expected Response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-02-12T10:30:00.000Z",
  "environment": "development"
}
```

### 2. Register a Superadmin
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123",
    "name": "Super Admin",
    "role": "superadmin"
  }'
```

### 3. Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123"
  }'
```

Save the token from the response!

### 4. Get Current User Profile
```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 📁 Project Structure

```
school-management-api/
├── config/              # Configuration files
│   ├── constants.js     # App constants
│   ├── database.js      # MongoDB connection
│   ├── jwt.js          # JWT configuration
│   └── index.js        # Config exports
├── connect/            
│   └── models/         # Mongoose models
│       ├── User.js
│       ├── School.js
│       ├── Classroom.js
│       ├── Student.js
│       └── index.js
├── managers/           # Business logic
│   ├── UserManager.js
│   ├── SchoolManager.js
│   ├── ClassroomManager.js
│   ├── StudentManager.js
│   └── index.js
├── mws/               # Middleware
│   ├── authenticate.js
│   ├── authorize.js
│   ├── validateRequest.js
│   ├── errorHandler.js
│   ├── rateLimiter.js
│   └── index.js
├── loaders/           # Route handlers
│   ├── authRoutes.js
│   ├── schoolRoutes.js
│   ├── classroomRoutes.js
│   └── studentRoutes.js
├── app.js            # Express app setup
├── index.js          # Server entry point
├── .env             # Environment variables
├── .gitignore       # Git ignore rules
└── package.json     # Dependencies
```

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile (requires auth)

### Schools (Coming soon)
- `POST /api/schools` - Create school (superadmin only)
- `GET /api/schools` - Get all schools
- `GET /api/schools/:id` - Get school by ID
- `PUT /api/schools/:id` - Update school
- `DELETE /api/schools/:id` - Delete school

### Classrooms (Coming soon)
- `POST /api/classrooms` - Create classroom
- `GET /api/classrooms` - Get all classrooms
- `GET /api/classrooms/:id` - Get classroom by ID
- `PUT /api/classrooms/:id` - Update classroom
- `DELETE /api/classrooms/:id` - Delete classroom

### Students (Coming soon)
- `POST /api/students` - Enroll student
- `GET /api/students` - Get all students
- `GET /api/students/:id` - Get student by ID
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student

## 🛡️ Security Features

- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with bcrypt
- Request validation
- Rate limiting
- Helmet security headers
- CORS enabled

## 📝 User Roles

### Superadmin
- Full system access
- Can create, read, update, delete schools
- Can manage all resources across all schools

### School Admin
- Limited to assigned school only
- Can manage classrooms and students in their school
- Cannot access other schools' data

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Make sure MongoDB is running
```bash
# Start MongoDB
mongod
# Or
sudo systemctl start mongod
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution:** Change port in `.env` file or kill the process using port 5000
```bash
# Find process
lsof -i :5000
# Kill process
kill -9 <PID>
```

### JWT Token Errors
Make sure you're including the token in the Authorization header:
```
Authorization: Bearer YOUR_TOKEN_HERE
```

## 📚 Next Steps

1. Implement complete school routes
2. Implement complete classroom routes
3. Implement complete student routes
4. Add comprehensive tests
5. Create API documentation (Swagger/Postman)
6. Deploy to production

## 👨‍💻 Development

```bash
# Run in development mode with auto-reload
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.