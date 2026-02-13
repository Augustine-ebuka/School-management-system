const { User, School, Classroom, Student } = require('../connect/models/index.js');

module.exports = {
  findByCode(code) {
    return School.findOne({ code: (code || '').toUpperCase() });
  },
  create(data) {
    return School.create({ ...data, code: (data.code || '').toUpperCase() });
  },
  list(query, { limit, skip, sort }) {
    return School.find(query).limit(limit).skip(skip).sort(sort);
  },
  count(query) {
    return School.countDocuments(query);
  },
  getById(id) {
    return School.findById(id);
  },
  getWithStats(id) {
    return School.findById(id).populate('classrooms').populate('students');
  },
  updateDoc(doc, data) {
    Object.assign(doc, data);
    return doc.save();
  },
  deleteById(id) {
    return School.findByIdAndDelete(id);
  },
  countClassrooms(schoolId) {
    return Classroom.countDocuments({ schoolId });
  },
  countStudents(schoolId) {
    return Student.countDocuments({ schoolId });
  },
  deleteClassrooms(schoolId) {
    return Classroom.deleteMany({ schoolId });
  },
  deleteStudents(schoolId) {
    return Student.deleteMany({ schoolId });
  },
};
