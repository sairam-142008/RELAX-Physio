// routes/settingsRoutes.js
'use strict';

const express = require('express');
const router = express.Router();
const { requireAdminAPI } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { getSettings, uploadImage, updateSettings } = require('../controllers/settingsController');

router.get('/', getSettings); // public
router.post('/upload', requireAdminAPI, upload.single('image'), uploadImage);
router.put('/', requireAdminAPI, updateSettings);

module.exports = router;
