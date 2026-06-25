// controllers/settingsController.js
'use strict';

const prisma = require('../lib/prisma');

// ── GET /api/settings - Public ────────────────────────
async function getSettings(req, res) {
  try {
    let settings = await prisma.settings.findFirst();
    if (!settings) {
      settings = await prisma.settings.create({ data: {} });
    }
    
    // Parse JSON strings back to objects for the frontend
    if (typeof settings.doctors === 'string') settings.doctors = JSON.parse(settings.doctors || '[]');
    if (typeof settings.therapies === 'string') settings.therapies = JSON.parse(settings.therapies || '[]');
    if (typeof settings.services === 'string') settings.services = JSON.parse(settings.services || '[]');
    if (typeof settings.availability === 'string') settings.availability = JSON.parse(settings.availability || '{}');

    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
}

// ── POST /api/settings/upload - Protected ─────────────
async function uploadImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const fileUrl = `/images/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to upload image' });
  }
}

// ── PUT /api/settings - Protected ─────────────────────
async function updateSettings(req, res) {
  try {
    const {
      primaryPhone, secondaryPhone, whatsappNumber, email,
      addressLine1, addressLine2, mapEmbedUrl, instagramUrl,
      homeConsultationFee, therapyCentreFee, massageFeeRange,
      doctors, therapies, services, availability,
    } = req.body;

    let settings = await prisma.settings.findFirst();

    const data = {};
    if (primaryPhone !== undefined) data.primaryPhone = primaryPhone;
    if (secondaryPhone !== undefined) data.secondaryPhone = secondaryPhone;
    if (whatsappNumber !== undefined) data.whatsappNumber = whatsappNumber;
    if (email !== undefined) data.email = email;
    if (addressLine1 !== undefined) data.addressLine1 = addressLine1;
    if (addressLine2 !== undefined) data.addressLine2 = addressLine2;
    if (mapEmbedUrl !== undefined) data.mapEmbedUrl = mapEmbedUrl;
    if (instagramUrl !== undefined) data.instagramUrl = instagramUrl;
    if (homeConsultationFee !== undefined) data.homeConsultationFee = homeConsultationFee;
    if (therapyCentreFee !== undefined) data.therapyCentreFee = therapyCentreFee;
    if (massageFeeRange !== undefined) data.massageFeeRange = massageFeeRange;
    if (doctors !== undefined) data.doctors = typeof doctors === 'string' ? doctors : JSON.stringify(doctors);
    if (therapies !== undefined) data.therapies = typeof therapies === 'string' ? therapies : JSON.stringify(therapies);
    if (services !== undefined) data.services = typeof services === 'string' ? services : JSON.stringify(services);
    if (availability !== undefined) data.availability = typeof availability === 'string' ? availability : JSON.stringify(availability);

    if (!settings) {
      settings = await prisma.settings.create({ data });
    } else {
      settings = await prisma.settings.update({ where: { id: settings.id }, data });
    }

    // Parse JSON strings back to objects for the frontend
    if (typeof settings.doctors === 'string') settings.doctors = JSON.parse(settings.doctors || '[]');
    if (typeof settings.therapies === 'string') settings.therapies = JSON.parse(settings.therapies || '[]');
    if (typeof settings.services === 'string') settings.services = JSON.parse(settings.services || '[]');
    if (typeof settings.availability === 'string') settings.availability = JSON.parse(settings.availability || '{}');

    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update settings: ' + err.message });
  }
}

module.exports = { getSettings, uploadImage, updateSettings };
