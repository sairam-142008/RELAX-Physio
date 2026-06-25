// server.js – RELAX Physiotherapy Centre
// Dr. M.A. Rafiq & Dr. Shahid Ali, B.P.T. | Bhongir, Bibi Nagar, Dist. Nalgonda
'use strict';

require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const prisma = require('./lib/prisma');

const appointmentRoutes = require('./routes/appointmentRoutes');
const authRoutes = require('./routes/authRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const patientRoutes = require('./routes/patientRoutes');
const whatsappRoutes = require('./routes/whatsappRoutes');
const { requireAdminPage } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Frontend lives one level up, in /frontend
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

// ── Middleware ────────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGIN || true,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Prevent direct access to .html files ──────────────
app.use((req, res, next) => {
  if (req.path.endsWith('.html')) {
    return res.redirect(req.path.slice(0, -5)); // e.g. /admin.html -> /admin
  }
  next();
});

// ── Static files (frontend) ───────────────────────────
app.use(express.static(FRONTEND_DIR));

// ── API routes ─────────────────────────────────────────
app.use('/api/admin', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/whatsapp', whatsappRoutes);

// ── Admin login page (public) ─────────────────────────
app.get('/admin-login', (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'admin-login.html'));
});

// ── Admin dashboard (protected) ───────────────────────
app.get('/admin', requireAdminPage, (_req, res) =>
  res.sendFile(path.join(FRONTEND_DIR, 'admin.html')));

// ── Health check ──────────────────────────────────────
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', clinic: 'RELAX Physiotherapy Centre', timestamp: new Date().toISOString() }));

// ── Fallback SPA ──────────────────────────────────────
app.get('*', (_req, res) =>
  res.sendFile(path.join(FRONTEND_DIR, 'index.html')));

// ── Connect DB (Neon PostgreSQL via Prisma) then start ─
async function start() {
  try {
    await prisma.$connect();
    console.log('✅  Neon PostgreSQL connected (via Prisma)');

    app.listen(PORT, () => {
      console.log('\n🏥  RELAX Physiotherapy Centre');
      console.log('    Dr. M.A. Rafiq & Dr. Shahid Ali, B.P.T.');
      console.log('─'.repeat(44));
      console.log(`🌐  Website      →  http://localhost:${PORT}`);
      console.log(`🔧  Admin        →  http://localhost:${PORT}/admin`);
      console.log(`🔑  Login        →  http://localhost:${PORT}/admin-login`);
      console.log(`📡  API          →  http://localhost:${PORT}/api/appointments`);
      console.log(`👥  Patients API →  http://localhost:${PORT}/api/patients`);
      console.log('─'.repeat(44));
    });
  } catch (err) {
    console.error('❌  Database connection failed:', err.message);
    process.exit(1);
  }
}

start();

// ── Graceful shutdown ──────────────────────────────────
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
