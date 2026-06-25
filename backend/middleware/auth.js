// middleware/auth.js
// Replaces the old express-session based requireAdminAPI with stateless JWT auth.
'use strict';

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'relax-physio-secret-key-2024';

function getTokenFromRequest(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  if (req.cookies && req.cookies.token) return req.cookies.token;
  return null;
}

/**
 * Protects API routes. Responds 401 JSON for /api/* requests.
 */
function requireAdminAPI(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) return res.status(401).json({ message: 'Unauthorized' });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.admin = payload; // { id, email }
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
}

/**
 * Protects HTML page routes (e.g. /admin). Redirects to login instead of JSON 401.
 */
function requireAdminPage(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) return res.redirect('/admin-login');

  try {
    jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    return res.redirect('/admin-login');
  }
}

module.exports = { requireAdminAPI, requireAdminPage, JWT_SECRET };
