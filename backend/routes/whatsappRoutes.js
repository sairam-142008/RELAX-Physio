// routes/whatsappRoutes.js
'use strict';

const express = require('express');
const router = express.Router();
const { requireAdminAPI } = require('../middleware/auth');
const { sendAppointmentConfirm, sendReminder, sendCustom } = require('../controllers/whatsappController');

router.post('/appointment-confirm', requireAdminAPI, sendAppointmentConfirm);
router.post('/reminder', requireAdminAPI, sendReminder);
router.post('/custom', requireAdminAPI, sendCustom);

module.exports = router;
