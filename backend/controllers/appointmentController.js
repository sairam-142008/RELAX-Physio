// controllers/appointmentController.js
'use strict';

const prisma = require('../lib/prisma');
const { sendAppointmentEmails, sendRejectionEmail } = require('../utils/mailer');
const { sendWhatsApp, appointmentConfirmMsg, appointmentRejectedMsg } = require('../utils/whatsapp');

// ── Validation helper ─────────────────────────────────
function validate(data) {
  const errors = [];
  if (!data.name || data.name.trim().length < 2) errors.push('Name is required (min 2 chars).');
  if (!data.phone || !/^[6-9]\d{9}$/.test(data.phone.trim())) errors.push('Valid 10-digit Indian mobile number required.');
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push('Invalid email format.');
  if (!data.treatment) errors.push('Treatment is required.');
  if (data.appointmentType && !['Home Consultation', 'Therapy Centre'].includes(data.appointmentType)) errors.push('Invalid appointment type.');
  if (!data.preferredDate) errors.push('Preferred date is required.');
  if (!data.preferredTime) errors.push('Preferred time is required.');
  return errors;
}

// Maps the human-readable enum values used by the frontend to the
// Prisma enum names (Prisma enums can't contain spaces).
function toPrismaAppointmentType(value) {
  return value === 'Home Consultation' ? 'Home_Consultation' : 'Therapy_Centre';
}
function fromPrismaAppointmentType(value) {
  return value === 'Home_Consultation' ? 'Home Consultation' : 'Therapy Centre';
}

// Reshapes a Prisma appointment row back to the original Mongo-style JSON
// shape the frontend already expects (appointmentType with a space, _id).
function serializeAppointment(a) {
  if (!a) return a;
  return {
    ...a,
    _id: a.id,
    appointmentType: fromPrismaAppointmentType(a.appointmentType),
  };
}

// ── GET /api/appointments ─────────────────────────────
async function listAppointments(req, res) {
  try {
    const { date, status, search, page = 1, limit = 200 } = req.query;
    const where = {};

    if (date) where.preferredDate = { startsWith: date };
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { treatment: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.appointment.count({ where }),
    ]);

    res.json({ appointments: appointments.map(serializeAppointment), total });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── POST /api/appointments ────────────────────────────
async function createAppointment(req, res) {
  try {
    const data = req.body;
    const errors = validate(data);
    if (errors.length) return res.status(400).json({ message: errors[0], errors });

    // Auto Approval Logic (based on clinic working hours in Settings)
    let isApproved = false;
    try {
      const settings = await prisma.settings.findFirst();
      if (settings && settings.availability && data.preferredDate && data.preferredTime) {
        const reqDate = new Date(data.preferredDate);
        if (!isNaN(reqDate.getTime())) {
          const dayOfWeek = reqDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
          const daySettings = settings.availability[dayOfWeek];

          if (daySettings && daySettings.isWorking) {
            const parseTime = (tStr) => {
              const match = tStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
              if (!match) return -1;
              let h = parseInt(match[1]);
              const m = parseInt(match[2]);
              const p = match[3] ? match[3].toUpperCase() : null;
              if (p === 'PM' && h !== 12) h += 12;
              if (p === 'AM' && h === 12) h = 0;
              return h * 60 + m;
            };
            const reqTimeVal = parseTime(data.preferredTime);
            const startTimeVal = parseTime(daySettings.start);
            const endTimeVal = parseTime(daySettings.end);

            if (reqTimeVal >= startTimeVal && reqTimeVal < endTimeVal) {
              isApproved = true;
            }
          }
        }
      }
    } catch (e) {
      console.error('Auto-approval error:', e);
    }

    const appointment = await prisma.appointment.create({
      data: {
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim().toLowerCase() || '',
        age: data.age ? parseInt(data.age) : null,
        gender: data.gender || null,
        address: data.address?.trim() || '',
        treatment: data.treatment,
        appointmentType: toPrismaAppointmentType(data.appointmentType),
        preferredDate: data.preferredDate,
        preferredTime: data.preferredTime,
        notes: data.notes?.trim() || '',
        status: isApproved ? 'approved' : 'pending',
      },
    });

    // Link/Create Patient Profile
    try {
      const existingPatient = await prisma.patient.findFirst({ where: { phone: appointment.phone } });

      if (existingPatient) {
        await prisma.patient.update({
          where: { id: existingPatient.id },
          data: {
            email: existingPatient.email || appointment.email || undefined,
            age: existingPatient.age ?? appointment.age ?? undefined,
            gender: existingPatient.gender ?? (appointment.gender || undefined),
            address: existingPatient.address || appointment.address || undefined,
            currentCondition: existingPatient.currentCondition || appointment.treatment || undefined,
            appointments: { connect: { id: appointment.id } },
          },
        });
      } else {
        await prisma.patient.create({
          data: {
            name: appointment.name,
            phone: appointment.phone,
            email: appointment.email,
            age: appointment.age,
            gender: appointment.gender,
            address: appointment.address,
            currentCondition: appointment.treatment,
            painBefore: 5,
            painCurrent: 5,
            mobilityBefore: 0,
            mobilityCurrent: 0,
            sessionsCompleted: 0,
            totalSessions: 10,
            exerciseCompletion: 0,
            appointments: { connect: { id: appointment.id } },
          },
        });
      }
    } catch (err) {
      console.error('Failed to link/create patient profile on appointment booking:', err.message);
    }

    // Send emails (non-blocking – don't fail the request if email fails)
    sendAppointmentEmails(serializeAppointment(appointment))
      .then((results) => {
        const failures = results.filter((r) => r.status === 'failed');
        if (failures.length) console.error('Appointment email failures:', failures);
      })
      .catch((err) => console.error('Appointment email debug failed:', err));

    // Auto-send WhatsApp confirmation if approved immediately upon booking
    if ((appointment.status === 'approved' || appointment.status === 'confirmed') && appointment.phone) {
      sendWhatsApp(appointment.phone, appointmentConfirmMsg(serializeAppointment(appointment)))
        .catch((err) => console.error('WhatsApp auto-confirm error:', err.message));
    }

    res.status(201).json({
      message: 'Appointment booked successfully!',
      appointment: serializeAppointment(appointment),
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── GET /api/appointments/:id ─────────────────────────
async function getAppointment(req, res) {
  try {
    const a = await prisma.appointment.findUnique({ where: { id: req.params.id } });
    if (!a) return res.status(404).json({ message: 'Appointment not found.' });
    res.json(serializeAppointment(a));
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── PATCH /api/appointments/:id/status ───────────────
async function updateAppointmentStatus(req, res) {
  try {
    const { status, rejectReason } = req.body;
    const allowed = ['pending', 'confirmed', 'approved', 'rejected', 'completed', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${allowed.join(', ')}` });
    }

    const updateData = { status };
    if (status === 'rejected' && rejectReason) {
      updateData.rejectReason = rejectReason;
    }

    let a;
    try {
      a = await prisma.appointment.update({ where: { id: req.params.id }, data: updateData });
    } catch (err) {
      if (err.code === 'P2025') return res.status(404).json({ message: 'Appointment not found.' });
      throw err;
    }

    const serialized = serializeAppointment(a);

    // Auto-send WhatsApp confirmation when status becomes 'confirmed' or 'approved'
    if ((status === 'confirmed' || status === 'approved') && a.phone) {
      sendWhatsApp(a.phone, appointmentConfirmMsg(serialized)).catch((err) =>
        console.error('WhatsApp confirmation failed:', err.message)
      );
    }

    // Auto-send WhatsApp and Email rejection when status becomes 'rejected'
    if (status === 'rejected') {
      let altSlots = [];
      if (['Doctor unavailable', 'Fully booked'].includes(rejectReason)) {
        altSlots = ['4:00 PM', '5:00 PM', '6:00 PM'];
      }
      if (a.email) sendRejectionEmail(serialized, altSlots).catch((e) => console.error(e));
      if (a.phone) sendWhatsApp(a.phone, appointmentRejectedMsg(serialized)).catch((e) => console.error(e));
    }

    res.json({ message: 'Status updated.', appointment: serialized });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── DELETE /api/appointments/:id ──────────────────────
async function deleteAppointment(req, res) {
  try {
    try {
      await prisma.appointment.delete({ where: { id: req.params.id } });
    } catch (err) {
      if (err.code === 'P2025') return res.status(404).json({ message: 'Appointment not found.' });
      throw err;
    }
    res.json({ message: 'Appointment deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── GET /api/appointments/available-slots ─────────────
async function getAvailableSlots(req, res) {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'Date is required' });

    const reqDate = new Date(date);
    if (isNaN(reqDate.getTime())) return res.status(400).json({ message: 'Invalid date format' });

    const dayOfWeek = reqDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const settings = await prisma.settings.findFirst();

    if (!settings || !settings.availability) {
      return res.json({ slots: [] });
    }

    let availability = settings.availability;
    if (typeof availability === 'string') {
      try { availability = JSON.parse(availability); } catch(e) { availability = {}; }
    }

    const daySettings = availability[dayOfWeek];
    if (!daySettings || !daySettings.isWorking) {
      return res.json({ slots: [], closed: true });
    }

    const parseTimeStr = (tStr) => {
      const match = tStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (!match) return null;
      let h = parseInt(match[1]);
      const m = parseInt(match[2]);
      const p = match[3] ? match[3].toUpperCase() : null;
      if (p === 'PM' && h !== 12) h += 12;
      if (p === 'AM' && h === 12) h = 0;
      return h * 60 + m;
    };

    const formatTimeStr = (minutes) => {
      let h = Math.floor(minutes / 60);
      let m = minutes % 60;
      const ampm = h >= 12 ? 'PM' : 'AM';
      if (h > 12) h -= 12;
      if (h === 0) h = 12;
      return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
    };

    const startMin = parseTimeStr(daySettings.start);
    const endMin = parseTimeStr(daySettings.end);

    if (startMin === null || endMin === null || startMin >= endMin) {
      return res.json({ slots: [] });
    }

    const allSlots = [];
    for (let currentMin = startMin; currentMin < endMin; currentMin += 60) {
      allSlots.push(formatTimeStr(currentMin));
    }

    const existingApps = await prisma.appointment.findMany({
      where: {
        preferredDate: date,
        status: { notIn: ['rejected', 'cancelled'] }
      },
      select: { preferredTime: true }
    });

    const bookedSlots = existingApps.map(a => a.preferredTime);
    let availableSlots = allSlots.filter(slot => !bookedSlots.includes(slot));

    const now = new Date();
    const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    if (date === todayStr) {
      const currentTotalMins = now.getHours() * 60 + now.getMinutes();
      availableSlots = availableSlots.filter(slot => {
        const slotMins = parseTimeStr(slot);
        return slotMins !== null && slotMins > currentTotalMins;
      });
    }

    res.json({ slots: availableSlots });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

module.exports = {
  listAppointments,
  createAppointment,
  getAppointment,
  updateAppointmentStatus,
  deleteAppointment,
  getAvailableSlots,
};
