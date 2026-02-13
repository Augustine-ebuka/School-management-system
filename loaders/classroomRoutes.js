const express = require('express');
const { authenticate, authorize } = require('../mws/index.js');
const ClassroomManager = require('../managers/classroom/Classroom.manager.js');
const router = express.Router();
const classroomManager = new ClassroomManager();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, ...filters } = req.query || {};
    if (req.user?.role === 'school_admin' && !filters.schoolId) {
      filters.schoolId = req.user.schoolId;
    }
    const result = await classroomManager.list(filters, { page, limit, sortBy, sortOrder });
    if (result?.error) return res.status(500).json({ success: false, message: result.error });
    return res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch classrooms' });
  }
});

router.get('/:id', async (req, res) => {
  const result = await classroomManager.list({ id: req.params.id }, { limit: 1 });
  if (result?.error) return res.status(500).json({ success: false, message: result.error });
  const classroom = result.items && result.items[0];
  if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found' });
  return res.json({ success: true, data: classroom });
});

router.post('/', authorize(['superadmin', 'school_admin']), async (req, res) => {
  if (req.user?.role === 'school_admin') {
    req.body.schoolId = req.user.schoolId;
  }
  if (req.user?._id) req.body.createdBy = req.user._id;
  const result = await classroomManager.create(req.body || {});
  if (result?.error) {
    const status = result.details ? 422 : 400;
    return res.status(status).json({ success: false, message: result.error, details: result.details });
  }
  return res.status(201).json({ success: true, data: result.classroom });
});

router.patch('/:id', authorize(['superadmin', 'school_admin']), async (req, res) => {
  const result = await classroomManager.update(req.params.id, req.body || {});
  if (result?.error) {
    const status = result.details ? 422 : 400;
    return res.status(status).json({ success: false, message: result.error, details: result.details });
  }
  return res.json({ success: true, data: result.classroom });
});

router.post('/:id/enroll', authorize(['superadmin', 'school_admin']), async (req, res) => {
  const count = parseInt(req.query.count || '1', 10);
  const result = await classroomManager.enroll(req.params.id, count);
  if (result?.error) return res.status(400).json({ success: false, message: result.error });
  return res.json({ success: true, data: result.classroom });
});

router.post('/:id/unenroll', authorize(['superadmin', 'school_admin']), async (req, res) => {
  const count = parseInt(req.query.count || '1', 10);
  const result = await classroomManager.unenroll(req.params.id, count);
  if (result?.error) return res.status(400).json({ success: false, message: result.error });
  return res.json({ success: true, data: result.classroom });
});

module.exports = router;
