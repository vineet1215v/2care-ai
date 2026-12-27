/**
 * User Routes
 */

const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { getCurrentUser, searchUsers, getPatients } = require('../controllers/userController');

router.get('/me', authenticateToken, getCurrentUser);
router.get('/search', authenticateToken, searchUsers);
router.get('/patients', authenticateToken, getPatients);

module.exports = router;
