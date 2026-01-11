/**
 * User Routes
 */

const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { getCurrentUser, searchUsers } = require('../controllers/userController');

router.get('/me', authenticateToken, getCurrentUser);
router.get('/search', authenticateToken, searchUsers);

module.exports = router;
