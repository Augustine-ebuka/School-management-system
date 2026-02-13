const Student = require('../connect/models/Student.js');

module.exports = {
  countBySchool(schoolId) {
    return Student.countDocuments({ schoolId });
  },
  deleteBySchool(schoolId) {
    return Student.deleteMany({ schoolId });
  },
  getById(id) {
    return Student.findById(id);
  },
  create(data) {
    return Student.create(data);
  },
  updateDoc(doc, data) {
    Object.assign(doc, data);
    return doc.save();
  },
  list(query, { limit, skip, sort }) {
    return Student.find(query).limit(limit).skip(skip).sort(sort);
  },
  count(query) {
    return Student.countDocuments(query);
  },
};
