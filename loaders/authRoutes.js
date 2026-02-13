const express = require('express');
const UserManager = require('../managers/user/User.manager.js');
const router = express.Router();

const userManager = new UserManager();

router.post('/register', async (req, res) => {
  try {
    const result = await userManager.createUser(req.body || {});
    if (result?.error) {
      const status = result.details ? 422 : (result.error === 'Email already registered' ? 409 : 400);
      return res.status(status).json({ success: false, message: result.error, details: result.details });
    }
    return res.status(201).json({ success: true, data: result.user });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create user' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const result = await userManager.login(req.body || {});
    if (result?.error) {
      const status = result.error === 'Login failed' ? 500 : 401;
      return res.status(status).json({ success: false, message: result.error });
    }
    return res.json({ success: true, data: { token: result.token, user: result.user } });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
});

module.exports = router;
