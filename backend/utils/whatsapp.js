// utils/whatsapp.js – RELAX Physiotherapy Centre
// Scalable WhatsApp via Twilio API
// Gracefully no-ops if credentials are not configured in .env
'use strict';

let twilioClient = null;

function getClient() {
  if (twilioClient) return twilioClient;
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token || sid.startsWith('AC_PLACEHOLDER')) return null;
  try {
    twilioClient = require('twilio')(sid, token);
    return twilioClient;
  } catch (e) {
    console.warn('⚠️  Twilio not initialized:', e.message);
    return null;
  }
}

/**
 * Send a WhatsApp message via Twilio
 * @param {string} toPhone  – 10-digit Indian number e.g. "9032116391"
 * @param {string} message  – Message body
 */
async function sendWhatsApp(toPhone, message) {
  const client = getClient();
  if (!client) {
    console.log(`[WhatsApp SKIP – no credentials] To: ${toPhone} | Msg: ${message.slice(0, 60)}…`);
    return { success: false, reason: 'not_configured' };
  }

  const from = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
  const to   = `whatsapp:+91${toPhone.replace(/\D/g, '').slice(-10)}`;

  try {
    const msg = await client.messages.create({ body: message, from, to });
    console.log(`✅ WhatsApp sent to ${to}: ${msg.sid}`);
    return { success: true, sid: msg.sid };
  } catch (err) {
    console.error(`❌ WhatsApp failed to ${to}:`, err.message);
    return { success: false, reason: err.message };
  }
}

// ── Message templates ──────────────────────────────────────

function appointmentConfirmMsg(appt) {
  return `🏥 *RELAX Physiotherapy Centre*\n\nDear *${appt.name}*,\n\nYour appointment has been ✅ *CONFIRMED*!\n\n📅 Date: ${appt.preferredDate}\n⏰ Time: ${appt.preferredTime}\n🩺 Treatment: ${appt.treatment}\n📍 Location: APHB Colony, Bhuvanagiri, Telangana\n\nFor queries, call: *9032116391*\n\nThank you for choosing RELAX Physiotherapy!`;
}

function appointmentReminderMsg(appt) {
  return `🔔 *Appointment Reminder – RELAX Physiotherapy*\n\nDear *${appt.name}*,\n\nThis is a reminder for your appointment:\n📅 Date: ${appt.preferredDate}\n⏰ Time: ${appt.preferredTime}\n🩺 Treatment: ${appt.treatment}\n\nPlease arrive 5 minutes early.\nClinic: APHB Colony, Bhuvanagiri\n📞 9032116391`;
}

function exerciseReminderMsg(patient, prescriptionTitle) {
  return `💪 *Daily Exercise Reminder – RELAX Physiotherapy*\n\nHello *${patient.name}*,\n\nDon't forget your prescribed exercises for today!\n📋 Plan: ${prescriptionTitle || 'Your Exercise Plan'}\n\nConsistent exercise accelerates your recovery! 🌟\n\nQuestions? Call: *9032116391*\n\nGet well soon! 🏥`;
}

function appointmentRejectedMsg(appt) {
  return `🏥 *RELAX Physiotherapy Centre*\n\nDear *${appt.name}*,\n\nYour appointment request for ${appt.preferredDate} at ${appt.preferredTime} was ❌ *REJECTED*.\n\nReason:\n${appt.rejectReason || 'Doctor unavailable'}\n\nPlease select another available time on our website.\n\nThank you,\nRELAX Physiotherapy Centre`;
}

module.exports = { sendWhatsApp, appointmentConfirmMsg, appointmentReminderMsg, exerciseReminderMsg, appointmentRejectedMsg };
