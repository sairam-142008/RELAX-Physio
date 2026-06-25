// controllers/patientController.js
'use strict';

const prisma = require('../lib/prisma');

// Reshapes a Prisma patient row back to the original Mongo-style JSON shape
// the frontend expects: _id, nested `recovery` object, appointmentIds array.
function serializePatient(p) {
  if (!p) return p;
  const {
    id,
    painBefore,
    painCurrent,
    mobilityBefore,
    mobilityCurrent,
    sessionsCompleted,
    totalSessions,
    exerciseCompletion,
    recoveryUpdatedAt,
    appointments,
    doctorNotes,
    ...rest
  } = p;

  return {
    ...rest,
    _id: id,
    recovery: {
      painBefore,
      painCurrent,
      mobilityBefore,
      mobilityCurrent,
      sessionsCompleted,
      totalSessions,
      exerciseCompletion,
      lastUpdated: recoveryUpdatedAt,
    },
    appointmentIds: appointments ? appointments.map((a) => ({ ...a, _id: a.id })) : undefined,
    doctorNotes: doctorNotes ? doctorNotes.map((n) => ({ ...n, _id: n.id })) : undefined,
  };
}

// ── GET /api/patients  (admin – list all) ─────────────────
async function listPatients(req, res) {
  try {
    const { search, page = 1, limit = 100 } = req.query;
    const where = { isActive: true };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { currentCondition: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.patient.count({ where }),
    ]);

    res.json({ patients: patients.map(serializePatient), total });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── GET /api/patients/token/:token  (public – patient view) ─
async function getPatientByToken(req, res) {
  try {
    const patient = await prisma.patient.findFirst({
      where: { profileToken: req.params.token, isActive: true },
      include: {
        appointments: {
          select: { id: true, preferredDate: true, preferredTime: true, treatment: true, status: true },
        },
      },
    });
    if (!patient) return res.status(404).json({ message: 'Patient profile not found.' });
    res.json(serializePatient(patient));
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── GET /api/patients/:id  (admin) ───────────────────────
async function getPatient(req, res) {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: req.params.id },
      include: {
        appointments: {
          select: { id: true, preferredDate: true, preferredTime: true, treatment: true, status: true, createdAt: true },
        },
        doctorNotes: { orderBy: { date: 'desc' } },
      },
    });
    if (!patient) return res.status(404).json({ message: 'Patient not found.' });
    res.json(serializePatient(patient));
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── POST /api/patients  (admin – create) ─────────────────
async function createPatient(req, res) {
  try {
    const {
      name, phone, email, age, gender, address, medicalHistory,
      currentCondition, treatmentPlan, appointmentId,
    } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ message: 'Patient name is required.' });
    }
    if (!phone || !/^[6-9]\d{9}$/.test(phone.trim())) {
      return res.status(400).json({ message: 'Valid 10-digit Indian mobile number required.' });
    }

    const existing = await prisma.patient.findFirst({ where: { phone: phone.trim(), isActive: true } });
    if (existing) {
      return res.status(400).json({ message: 'A patient with this phone already exists.', patientId: existing.id });
    }

    const patient = await prisma.patient.create({
      data: {
        name: name.trim(),
        phone: phone.trim(),
        email: email?.trim().toLowerCase() || '',
        age: age ? parseInt(age) : null,
        gender: gender || null,
        address: address?.trim() || '',
        medicalHistory: Array.isArray(medicalHistory) ? medicalHistory : (medicalHistory ? [medicalHistory] : []),
        currentCondition: currentCondition?.trim() || '',
        treatmentPlan: treatmentPlan?.trim() || '',
        appointments: appointmentId ? { connect: { id: appointmentId } } : undefined,
      },
    });

    res.status(201).json({ message: 'Patient profile created.', patient: serializePatient(patient) });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── PUT /api/patients/:id  (admin – update full profile) ──
async function updatePatient(req, res) {
  try {
    const {
      name, phone, email, age, gender, address, medicalHistory,
      currentCondition, treatmentPlan,
    } = req.body;

    const data = {};
    if (name) data.name = name.trim();
    if (phone) data.phone = phone.trim();
    if (email !== undefined) data.email = email.trim().toLowerCase();
    if (age !== undefined) data.age = age ? parseInt(age) : null;
    if (gender !== undefined) data.gender = gender || null;
    if (address !== undefined) data.address = address.trim();
    if (currentCondition !== undefined) data.currentCondition = currentCondition.trim();
    if (treatmentPlan !== undefined) data.treatmentPlan = treatmentPlan.trim();
    if (medicalHistory !== undefined) data.medicalHistory = Array.isArray(medicalHistory) ? medicalHistory : [medicalHistory];

    let patient;
    try {
      patient = await prisma.patient.update({ where: { id: req.params.id }, data });
    } catch (err) {
      if (err.code === 'P2025') return res.status(404).json({ message: 'Patient not found.' });
      throw err;
    }

    res.json({ message: 'Patient profile updated.', patient: serializePatient(patient) });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── PATCH /api/patients/:id/recovery  (admin – update recovery) ─
async function updateRecovery(req, res) {
  try {
    const {
      painBefore, painCurrent, mobilityBefore, mobilityCurrent,
      sessionsCompleted, totalSessions, exerciseCompletion,
    } = req.body;

    const data = { recoveryUpdatedAt: new Date() };
    if (painBefore !== undefined) data.painBefore = Number(painBefore);
    if (painCurrent !== undefined) data.painCurrent = Number(painCurrent);
    if (mobilityBefore !== undefined) data.mobilityBefore = Number(mobilityBefore);
    if (mobilityCurrent !== undefined) data.mobilityCurrent = Number(mobilityCurrent);
    if (sessionsCompleted !== undefined) data.sessionsCompleted = Number(sessionsCompleted);
    if (totalSessions !== undefined) data.totalSessions = Number(totalSessions);
    if (exerciseCompletion !== undefined) data.exerciseCompletion = Number(exerciseCompletion);

    let patient;
    try {
      patient = await prisma.patient.update({ where: { id: req.params.id }, data });
    } catch (err) {
      if (err.code === 'P2025') return res.status(404).json({ message: 'Patient not found.' });
      throw err;
    }

    res.json({
      message: 'Recovery data updated.',
      recovery: {
        painBefore: patient.painBefore,
        painCurrent: patient.painCurrent,
        mobilityBefore: patient.mobilityBefore,
        mobilityCurrent: patient.mobilityCurrent,
        sessionsCompleted: patient.sessionsCompleted,
        totalSessions: patient.totalSessions,
        exerciseCompletion: patient.exerciseCompletion,
        lastUpdated: patient.recoveryUpdatedAt,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── POST /api/patients/:id/notes  (admin – add doctor note) ─
async function addDoctorNote(req, res) {
  try {
    const { note, addedBy } = req.body;
    if (!note || note.trim().length < 2) {
      return res.status(400).json({ message: 'Note text is required.' });
    }

    const patientExists = await prisma.patient.findUnique({ where: { id: req.params.id } });
    if (!patientExists) return res.status(404).json({ message: 'Patient not found.' });

    await prisma.doctorNote.create({
      data: {
        note: note.trim(),
        addedBy: addedBy || 'Dr.',
        date: new Date(),
        patientId: req.params.id,
      },
    });

    const notes = await prisma.doctorNote.findMany({ where: { patientId: req.params.id }, orderBy: { date: 'desc' } });
    res.json({ message: 'Note added.', notes: notes.map((n) => ({ ...n, _id: n.id })) });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── POST /api/patients/:id/link-appointment ──────────────
async function linkAppointment(req, res) {
  try {
    const { appointmentId } = req.body;
    const patient = await prisma.patient.findUnique({ where: { id: req.params.id } });
    if (!patient) return res.status(404).json({ message: 'Patient not found.' });

    await prisma.patient.update({
      where: { id: req.params.id },
      data: { appointments: { connect: { id: appointmentId } } },
    });

    res.json({ message: 'Appointment linked.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── DELETE /api/patients/:id  (admin – soft delete) ──────
async function deletePatient(req, res) {
  try {
    let patient;
    try {
      patient = await prisma.patient.update({ where: { id: req.params.id }, data: { isActive: false } });
    } catch (err) {
      if (err.code === 'P2025') return res.status(404).json({ message: 'Patient not found.' });
      throw err;
    }
    res.json({ message: 'Patient profile removed.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── GET /api/patients/stats/summary  (admin – analytics) ──
async function getPatientStatsSummary(req, res) {
  try {
    const total = await prisma.patient.count({ where: { isActive: true } });

    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    const newThisMonth = await prisma.patient.count({
      where: { isActive: true, createdAt: { gte: thisMonth } },
    });

    const patients = await prisma.patient.findMany({
      where: { isActive: true },
      select: { painBefore: true, painCurrent: true },
    });

    let totalRecovery = 0;
    let counted = 0;
    patients.forEach((p) => {
      if (p.painBefore > 0) {
        const improvement = ((p.painBefore - p.painCurrent) / p.painBefore) * 100;
        totalRecovery += Math.max(0, improvement);
        counted++;
      }
    });
    const avgRecovery = counted > 0 ? Math.round(totalRecovery / counted) : 0;

    res.json({ total, newThisMonth, avgRecovery });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

module.exports = {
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
};
