// controllers/whatsappController.js
'use strict';

const prisma = require('../lib/prisma');
const { sendWhatsApp, appointmentConfirmMsg, appointmentReminderMsg } = require('../utils/whatsapp');

function fromPrismaAppointmentType(value) {
  return value === 'Home_Consultation' ? 'Home Consultation' : 'Therapy Centre';
}
function serializeAppointment(a) {
  if (!a) return a;
  return { ...a, _id: a.id, appointmentType: fromPrismaAppointmentType(a.appointmentType) };
}

// ── POST /api/whatsapp/appointment-confirm ────────────────
async function sendAppointmentConfirm(req, res) {
  try {
    const { appointmentId } = req.body;
    const appt = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appt) return res.status(404).json({ message: 'Appointment not found.' });

    const result = await sendWhatsApp(appt.phone, appointmentConfirmMsg(serializeAppointment(appt)));
    res.json({ message: 'WhatsApp confirmation sent.', result });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── POST /api/whatsapp/reminder ───────────────────────────
async function sendReminder(req, res) {
  try {
    const { appointmentId } = req.body;
    const appt = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appt) return res.status(404).json({ message: 'Appointment not found.' });

    const result = await sendWhatsApp(appt.phone, appointmentReminderMsg(serializeAppointment(appt)));
    res.json({ message: 'WhatsApp reminder sent.', result });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// ── POST /api/whatsapp/custom ─────────────────────────────
async function sendCustom(req, res) {
  try {
    const { phone, message } = req.body;
    if (!phone || !message) return res.status(400).json({ message: 'Phone and message are required.' });

    const result = await sendWhatsApp(phone, message);
    res.json({ message: 'WhatsApp message sent.', result });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

module.exports = { sendAppointmentConfirm, sendReminder, sendCustom };
