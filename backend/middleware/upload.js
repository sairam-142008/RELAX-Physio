// middleware/upload.js
// Multer disk-storage config for therapy/service image uploads.
'use strict';

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Frontend lives in ../frontend relative to this backend folder.
// Images are served statically by the frontend (or a static host in prod),
// so uploads are written directly into frontend/images/uploads.
const uploadDir = path.join(__dirname, '..', '..', 'frontend', 'images', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webp';
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'therapy-' + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) return cb(null, true);
    cb(new Error('Only images (jpg, png, gif, webp) are allowed!'));
  },
});

module.exports = upload;
