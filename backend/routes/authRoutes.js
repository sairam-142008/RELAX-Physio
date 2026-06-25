// routes/authRoutes.js
'use strict';

const express = require('express');
const router = express.Router();
const { requireAdminAPI } = require('../middleware/auth');
const { login, logout, check } = require('../controllers/authController');

router.post('/login', login);
router.post('/logout', logout);
router.get('/check', requireAdminAPI, check);

module.exports = router;
