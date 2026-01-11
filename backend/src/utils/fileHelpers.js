/**
 * File handling utilities
 */

const fs = require('fs');
const path = require('path');

const sanitizeFilename = (filename) => {
  // Remove special characters and limit length
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .substring(0, 200);
};

const ensureDirectoryExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const deleteFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

const getFileExtension = (filename) => {
  return path.extname(filename).toLowerCase();
};

const getMimeType = (filePath) => {
  const ext = getFileExtension(filePath);
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png'
  };
  return mimeTypes[ext] || 'application/octet-stream';
};

module.exports = {
  sanitizeFilename,
  ensureDirectoryExists,
  deleteFile,
  getFileExtension,
  getMimeType
};
