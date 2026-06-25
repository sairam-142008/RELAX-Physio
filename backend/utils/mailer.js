// utils/mailer.js
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT || '587'),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

function logEmailConfigWarnings() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('⚠️  Email credentials are not configured. Set EMAIL_USER and EMAIL_PASS in .env');
  }
}
logEmailConfigWarnings();

function fmtDate(s) {
  if (!s) return '—';
  try { return new Date(s).toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' }); }
  catch { return s; }
}

const CLINIC_ADDR = 'APHB Colony, Bhuvanagiri, Telangana 508116';
const CLINIC_DOCTORS = 'Dr. M.A. Rafiq &amp; Dr. Shahid Ali, B.P.T.';

const baseStyle = `
  body{font-family:Arial,sans-serif;background:#f0f6ff;margin:0;padding:20px}
  .wrap{max-width:600px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.1)}
  .hdr{background:linear-gradient(135deg,#1a5fa8,#0fb8d4);padding:32px;text-align:center;color:#fff}
  .hdr h1{margin:0;font-size:1.5rem}
  .hdr p{margin:6px 0 0;opacity:.85;font-size:.88rem}
  .body{padding:28px}
  .badge{display:inline-block;background:#e8f1fb;color:#1a5fa8;font-weight:700;padding:6px 16px;border-radius:50px;font-size:.8rem;margin-bottom:18px}
  table{width:100%;border-collapse:collapse}
  tr:nth-child(even) td{background:#f8fbff}
  td{padding:11px 14px;border-bottom:1px solid #e4eef8;font-size:.9rem}
  td:first-child{font-weight:600;color:#1a5fa8;width:42%}
  .foot{background:#f0f6ff;padding:16px;text-align:center;font-size:.76rem;color:#6b8299;border-top:1px solid #dde6f0}
`;

function clinicHtml(d) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"/><style>${baseStyle}</style></head>
<body><div class="wrap">
  <div class="hdr"><h1>💙 RELAX Physiotherapy Centre</h1><p>${CLINIC_DOCTORS} | Bhongir, Nalgonda</p></div>
  <div class="body">
    <div class="badge">📋 New Appointment Request</div>
    <table>
      <tr><td>Patient Name</td><td>${d.name}</td></tr>
      <tr><td>Mobile</td><td>${d.phone}</td></tr>
      <tr><td>Email</td><td>${d.email||'Not provided'}</td></tr>
      <tr><td>Age / Gender</td><td>${d.age||'—'} / ${d.gender||'—'}</td></tr>
      <tr><td>Address</td><td>${d.address||'Not provided'}</td></tr>
      <tr><td>Treatment Required</td><td><strong>${d.treatment}</strong></td></tr>
      <tr><td>Appointment Type</td><td><strong>${d.appointmentType || 'Therapy Centre'}</strong></td></tr>
      <tr><td>Preferred Date</td><td><strong>${fmtDate(d.preferredDate)}</strong></td></tr>
      <tr><td>Preferred Time</td><td><strong>${d.preferredTime}</strong></td></tr>
      <tr><td>Additional Notes</td><td>${d.notes||'None'}</td></tr>
    </table>
  </div>
  <div class="foot">RELAX Physiotherapy Centre | 9032116391 | 9966056768<br/>${CLINIC_ADDR}</div>
</div></body></html>`;
}

function patientHtml(d) {
  const isApproved = d.status === 'approved' || d.status === 'confirmed';
  const badgeHtml = isApproved 
    ? '<div class="ok">✅ Your appointment is approved!</div>'
    : '<div class="ok" style="background:#e8f1fb;border-color:#1a5fa8;color:#1a5fa8">⏳ Your appointment request is waiting for admin approval.</div>';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"/><style>${baseStyle}
    .ok{background:#d4f5e5;border:1px solid #a3e6c3;border-radius:10px;padding:14px 18px;color:#059669;font-weight:600;margin-bottom:18px}
    .info{background:#e8f1fb;border-radius:10px;padding:16px 18px;font-size:.88rem;color:#3d5166;margin-top:18px}
  </style></head>
<body><div class="wrap">
  <div class="hdr"><h1>💙 RELAX Physiotherapy Centre</h1><p>Appointment ${isApproved ? 'Confirmed' : 'Received'}</p></div>
  <div class="body">
    ${badgeHtml}
    <p style="color:#3d5166;margin-bottom:16px">Dear <strong>${d.name}</strong>, thank you for booking with us. Here are your details:</p>
    <table>
      <tr><td>Treatment</td><td><strong>${d.treatment}</strong></td></tr>
      <tr><td>Appointment Type</td><td><strong>${d.appointmentType || 'Therapy Centre'}</strong></td></tr>
      <tr><td>Date</td><td><strong>${fmtDate(d.preferredDate)}</strong></td></tr>
      <tr><td>Time</td><td><strong>${d.preferredTime}</strong></td></tr>
      <tr><td>Doctors</td><td>${CLINIC_DOCTORS}</td></tr>
    </table>
    <div class="info">
      📍 <strong>Address:</strong> ${CLINIC_ADDR}<br/>
      📞 <strong>Phone:</strong> 9032116391 / 9966056768<br/>
      🕐 <strong>Hours:</strong> Mon–Sat: 9:00 AM – 7:00 PM
    </div>
    <p style="font-size:.84rem;color:#6b8299;margin-top:14px">Our team will call to confirm. For queries, call or WhatsApp <strong>9032116391</strong>.</p>
  </div>
  <div class="foot">© 2025 RELAX Physiotherapy Centre, Bhongir, Bibi Nagar, Dist. Nalgonda</div>
</div></body></html>`;
}

function rejectionHtml(d, alternativeSlots = []) {
  let altHtml = '';
  if (alternativeSlots && alternativeSlots.length > 0) {
    altHtml = `<div class="info">
      <strong>Available slots:</strong><br/>
      ${alternativeSlots.join('<br/>')}<br/><br/>
      <a href="${process.env.PUBLIC_URL || 'http://localhost:3000'}">Click here to reschedule</a>
    </div>`;
  }

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"/><style>${baseStyle}
    .err{background:#fde8e8;border:1px solid #f9bcbc;border-radius:10px;padding:14px 18px;color:#c81e1e;font-weight:600;margin-bottom:18px}
    .info{background:#e8f1fb;border-radius:10px;padding:16px 18px;font-size:.88rem;color:#3d5166;margin-top:18px}
  </style></head>
<body><div class="wrap">
  <div class="hdr"><h1>💙 RELAX Physiotherapy Centre</h1><p>Appointment Request Update</p></div>
  <div class="body">
    <div class="err">❌ Appointment Request Rejected</div>
    <p style="color:#3d5166;margin-bottom:16px">Hello <strong>${d.name}</strong>,</p>
    <p style="color:#3d5166;margin-bottom:16px">Your appointment request for <strong>${fmtDate(d.preferredDate)}</strong> at <strong>${d.preferredTime}</strong> has been rejected.</p>
    <p style="color:#3d5166;margin-bottom:16px"><strong>Reason:</strong> ${d.rejectReason || 'Unavailable'}</p>
    ${altHtml ? altHtml : '<p style="color:#3d5166;margin-bottom:16px">Please choose another available appointment slot.</p>'}
    <p style="color:#3d5166;margin-bottom:16px">Thank you.<br/>RELAX Physiotherapy Centre</p>
  </div>
  <div class="foot">© 2025 RELAX Physiotherapy Centre, Bhongir, Bibi Nagar, Dist. Nalgonda</div>
</div></body></html>`;
}

async function sendAppointmentEmails(data) {
  const from   = `"RELAX Physio Appointments" <${process.env.EMAIL_USER}>`;
  const clinic = process.env.CLINIC_EMAIL || 'marafiq907@gmail.com';
  const results = [];

  try {
    await transporter.sendMail({ from, to: clinic,
      subject: 'New Appointment Booking – RELAX Physiotherapy Centre',
      html: clinicHtml(data) });
    results.push({ to:'clinic', status:'sent' });
  } catch(e) {
    const errInfo = { to:'clinic', status:'failed', error:e instanceof Error ? e.message : String(e) };
    console.error('Appointment email debug:', errInfo, e instanceof Error ? e.stack : e);
    results.push(errInfo);
  }

  if (data.email) {
    try {
      const isApproved = data.status === 'approved' || data.status === 'confirmed';
      await transporter.sendMail({ from: `"RELAX Physiotherapy Centre" <${process.env.EMAIL_USER}>`,
        to: data.email,
        subject: isApproved ? 'Appointment Approved – RELAX Physiotherapy Centre' : 'Appointment Request Received – RELAX Physiotherapy Centre',
        html: patientHtml(data) });
      results.push({ to:'patient', status:'sent' });
    } catch(e) {
      const errInfo = { to:'patient', status:'failed', error:e instanceof Error ? e.message : String(e) };
      console.error('Appointment email debug:', errInfo, e instanceof Error ? e.stack : e);
      results.push(errInfo);
    }
  }
  return results;
}

async function sendRejectionEmail(data, alternativeSlots = []) {
  if (!data.email) return;
  try {
    await transporter.sendMail({ 
      from: `"RELAX Physiotherapy Centre" <${process.env.EMAIL_USER}>`,
      to: data.email,
      subject: 'Appointment Request Update – RELAX Physiotherapy Centre',
      html: rejectionHtml(data, alternativeSlots) 
    });
  } catch(e) {
    console.error('Rejection email failed:', e);
  }
}

module.exports = { sendAppointmentEmails, sendRejectionEmail };
