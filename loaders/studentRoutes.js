const express = require('express');
const { authenticate, authorize } = require('../mws/index.js');
const StudentManager = require('../managers/student/Student.manager.js');
const router = express.Router();
const studentManager = new StudentManager();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, ...filters } = req.query || {};
    if (req.user?.role === 'school_admin' && !filters.schoolId) {
      filters.schoolId = req.user.schoolId;
    }
    const result = await studentManager.list(filters, { page, limit, sortBy, sortOrder });
    if (result?.error) return res.status(500).json({ success: false, message: result.error });
    return res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
});

router.post('/', authorize(['superadmin', 'school_admin']), async (req, res) => {
  if (req.user?.role === 'school_admin') {
    req.body.schoolId = req.user.schoolId;
  }
  if (req.user?._id) req.body.createdBy = req.user._id;
  const result = await studentManager.create(req.body || {});
  if (result?.error) {
    const status = result.details ? 422 : 400;
    return res.status(status).json({ success: false, message: result.error, details: result.details });
  }
  return res.status(201).json({ success: true, data: result.student });
});

router.patch('/:id', authorize(['superadmin', 'school_admin']), async (req, res) => {
  const result = await studentManager.update(req.params.id, req.body || {});
  if (result?.error) {
    const status = result.details ? 422 : 400;
    return res.status(status).json({ success: false, message: result.error, details: result.details });
  }
  return res.json({ success: true, data: result.student });
});

router.get('/:id', async (req, res) => {
  const result = await studentManager.getById(req.params.id);
  if (result?.error) {
    const status = result.error === 'Student not found' ? 404 : 500;
    return res.status(status).json({ success: false, message: result.error });
  }
  return res.json({ success: true, data: result.student });
});

router.post('/:id/transfer', authorize(['superadmin', 'school_admin']), async (req, res) => {
  const { newClassroomId } = req.body || {};
  const result = await studentManager.transfer(req.params.id, newClassroomId);
  if (result?.error) return res.status(400).json({ success: false, message: result.error });
  return res.json({ success: true, data: result.student });
});

router.post('/:id/withdraw', authorize(['superadmin', 'school_admin']), async (req, res) => {
  const result = await studentManager.withdraw(req.params.id);
  if (result?.error) return res.status(400).json({ success: false, message: result.error });
  return res.json({ success: true, data: result.student });
});

module.exports = router;
