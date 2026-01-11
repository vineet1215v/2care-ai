/**
 * Vitals Routes
 */

const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { getVitalTypesList, getTrends } = require('../controllers/vitalController');

router.get('/types', authenticateToken, getVitalTypesList);
router.get('/trends', authenticateToken, getTrends);

module.exports = router;
