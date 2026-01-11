/**
 * Multer File Upload Configuration
 */

const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { sanitizeFilename, ensureDirectoryExists } = require('../utils/fileHelpers');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userId = req.user.id;
    const uploadDir = path.join(process.env.UPLOAD_DIR || './uploads', userId.toString());

    // Ensure directory exists
    ensureDirectoryExists(uploadDir);

    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const sanitizedName = sanitizeFilename(file.originalname);
    const filename = `${uniqueId}_${sanitizedName}`;
    cb(null, filename);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png'
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF and image files allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 // 10MB default
  }
});

module.exports = upload;
