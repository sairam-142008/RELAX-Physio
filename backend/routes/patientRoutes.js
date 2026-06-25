// routes/patientRoutes.js
'use strict';

const express = require('express');
const router = express.Router();
const { requireAdminAPI } = require('../middleware/auth');
const {
  listPatients,
  getPatientByToken,
  getPatient,
  createPatient,
  updatePatient,
  updateRecovery,
  addDoctorNote,
  linkAppointment,
  deletePatient,
  getPatientStatsSummary,
} = require('../controllers/patientController');

// NOTE: route order matters — specific multi-segment paths (stats/summary,
// token/:token) must be registered; Express only falls through to `/:id`
// when the path doesn't match a more specific pattern first.
router.get('/', requireAdminAPI, listPatients);
router.get('/token/:token', getPatientByToken); // public — patient self-view
router.get('/stats/summary', requireAdminAPI, getPatientStatsSummary);
router.get('/:id', requireAdminAPI, getPatient);
router.post('/', requireAdminAPI, createPatient);
router.put('/:id', requireAdminAPI, updatePatient);
router.patch('/:id/recovery', requireAdminAPI, updateRecovery);
router.post('/:id/notes', requireAdminAPI, addDoctorNote);
router.post('/:id/link-appointment', requireAdminAPI, linkAppointment);
router.delete('/:id', requireAdminAPI, deletePatient);

module.exports = router;
