const express = require('express');
const { authenticate, authorize } = require('../mws/index.js');
const SchoolManager = require('../managers/school/School.manager.js');
const router = express.Router();
const schoolManager = new SchoolManager();

router.use(authenticate);

router.post('/', authorize(['superadmin']), async (req, res) => {
  if (req.user?._id) req.body.createdBy = req.user._id;
  const result = await schoolManager.create(req.body || {});
  if (result?.error) {
    const status = result.details ? 422 : 400;
    return res.status(status).json({ success: false, message: result.error, details: result.details });
  }
  return res.status(201).json({ success: true, data: result.school });
});

router.get('/', async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, ...filters } = req.query || {};
    const result = await schoolManager.list(filters, { page, limit, sortBy, sortOrder });
    if (result?.error) return res.status(500).json({ success: false, message: result.error });
    return res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch schools' });
  }
});

router.get('/:id', async (req, res) => {
  const result = await schoolManager.getById(req.params.id, req.query.includeStats === 'true');
  if (result?.error) return res.status(404).json({ success: false, message: result.error });
  return res.json({ success: true, data: result.school });
});

router.patch('/:id', authorize(['superadmin']), async (req, res) => {
  const result = await schoolManager.update(req.params.id, req.body || {});
  if (result?.error) return res.status(400).json({ success: false, message: result.error });
  return res.json({ success: true, data: result.school });
});

router.delete('/:id', authorize(['superadmin']), async (req, res) => {
  const force = (req.query.force === 'true');
  const result = await schoolManager.delete(req.params.id, force);
  if (result?.error) return res.status(400).json({ success: false, message: result.error });
  return res.json({ success: true, data: result });
});

module.exports = router;
