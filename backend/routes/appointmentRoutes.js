// routes/appointmentRoutes.js
'use strict';

const express = require('express');
const router = express.Router();
const { requireAdminAPI } = require('../middleware/auth');
const {
  listAppointments,
  createAppointment,
  getAppointment,
  updateAppointmentStatus,
  deleteAppointment,
  getAvailableSlots,
} = require('../controllers/appointmentController');

router.get('/', requireAdminAPI, listAppointments);
router.get('/available-slots', getAvailableSlots); // public
router.post('/', createAppointment); // public — patient booking form
router.get('/:id', requireAdminAPI, getAppointment);
router.patch('/:id/status', requireAdminAPI, updateAppointmentStatus);
router.delete('/:id', requireAdminAPI, deleteAppointment);

module.exports = router;
