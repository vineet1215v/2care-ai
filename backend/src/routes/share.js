/**
 * Share Routes
 */

const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { shareReport, getSharedWith, revokeAccess } = require('../controllers/shareController');

router.post('/', authenticateToken, shareReport);
router.get('/report/:reportId', authenticateToken, getSharedWith);
router.delete('/:shareId', authenticateToken, revokeAccess);

module.exports = router;
