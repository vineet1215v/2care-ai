/**
 * Care Routes — Medication Schedules, Logs & Daily Check-ins
 */

const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const {
  getMedications,
  addMedication,
  logMedicationDose,
  removeMedication,
  getCheckins,
  submitCheckin
} = require('../controllers/careController');

router.get('/medications', authenticateToken, getMedications);
router.post('/medications', authenticateToken, addMedication);
router.post('/medications/:id/log', authenticateToken, logMedicationDose);
router.delete('/medications/:id', authenticateToken, removeMedication);

router.get('/checkins', authenticateToken, getCheckins);
router.post('/checkins', authenticateToken, submitCheckin);

module.exports = router;
