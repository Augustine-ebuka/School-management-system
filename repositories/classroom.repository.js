const Classroom = require('../connect/models/Classroom.js');

module.exports = {
  countBySchool(schoolId) {
    return Classroom.countDocuments({ schoolId });
  },
  deleteBySchool(schoolId) {
    return Classroom.deleteMany({ schoolId });
  },
  getById(id) {
    return Classroom.findById(id);
  },
  create(data) {
    return Classroom.create(data);
  },
  updateDoc(doc, data) {
    Object.assign(doc, data);
    return doc.save();
  },
  list(query, { limit, skip, sort }) {
    return Classroom.find(query).limit(limit).skip(skip).sort(sort);
  },
  count(query) {
    return Classroom.countDocuments(query);
  },
};
