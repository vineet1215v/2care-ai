/**
 * Report Routes
 */

const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  uploadReport,
  getAllReports,
  getReportDetails,
  downloadReport,
  deleteReportById
} = require('../controllers/reportController');

router.post('/', authenticateToken, upload.single('file'), uploadReport);
router.get('/', authenticateToken, getAllReports);
router.get('/:id', authenticateToken, getReportDetails);
router.get('/:id/download', authenticateToken, downloadReport);
router.delete('/:id', authenticateToken, deleteReportById);

module.exports = router;
