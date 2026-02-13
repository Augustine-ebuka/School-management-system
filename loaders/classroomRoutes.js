const express = require('express');
const ClassroomManager = require('../managers/classroom/Classroom.manager.js');
const router = express.Router();
const classroomManager = new ClassroomManager();

router.get('/', async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, ...filters } = req.query || {};
    const result = await classroomManager.list(filters, { page, limit, sortBy, sortOrder });
    if (result?.error) return res.status(500).json({ success: false, message: result.error });
    return res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch classrooms' });
  }
});

router.post('/', async (req, res) => {
  const result = await classroomManager.create(req.body || {});
  if (result?.error) {
    const status = result.details ? 422 : 400;
    return res.status(status).json({ success: false, message: result.error, details: result.details });
  }
  return res.status(201).json({ success: true, data: result.classroom });
});

router.patch('/:id', async (req, res) => {
  const result = await classroomManager.update(req.params.id, req.body || {});
  if (result?.error) {
    const status = result.details ? 422 : 400;
    return res.status(status).json({ success: false, message: result.error, details: result.details });
  }
  return res.json({ success: true, data: result.classroom });
});

module.exports = router;
