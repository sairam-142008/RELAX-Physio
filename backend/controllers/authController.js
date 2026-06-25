// controllers/authController.js
// Admin authentication backed by the `admins` table (bcrypt password hash + JWT).
'use strict';

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const { JWT_SECRET } = require('../middleware/auth');

const TOKEN_EXPIRY = '8h'; // matches the old 8-hour session cookie maxAge

// ── POST /api/admin/login ──────────────────────────────
async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const admin = await prisma.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!admin || !admin.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, admin.passwordHash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

    const token = jwt.sign({ id: admin.id, email: admin.email }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });

    // Also set as httpOnly cookie so existing page-redirect flow keeps working
    res.cookie('token', token, {
      httpOnly: true,
      maxAge: 8 * 60 * 60 * 1000,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });

    return res.json({ success: true, message: 'Login successful.', token });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
}

// ── POST /api/admin/logout ─────────────────────────────
async function logout(req, res) {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out.' });
}

// ── GET /api/admin/check ────────────────────────────────
async function check(req, res) {
  // req.admin is populated by requireAdminAPI middleware
  return res.json({ authenticated: true, email: req.admin.email });
}

module.exports = { login, logout, check };
