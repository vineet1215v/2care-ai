/**
 * Care Controller — Medication Reminders & Daily Health Check-ins
 */

const {
  createMedicationPlan,
  getMedicationPlansByUser,
  getMedicationById,
  deleteMedicationPlan,
  upsertMedicationLog,
  createDailyCheckin,
  getCheckinsByUser,
  getRecentCheckinsAllPatients
} = require('../models/db');

const getTodayIso = () => new Date().toISOString().split('T')[0];

const getMedications = async (req, res, next) => {
  try {
    const targetUserId =
      req.user.role === 'doctor' && req.query.patient_id
        ? parseInt(req.query.patient_id, 10)
        : req.user.id;
    const today = req.query.date || getTodayIso();
    const medications = await getMedicationPlansByUser(targetUserId, today);
    res.json({ date: today, medications });
  } catch (error) {
    next(error);
  }
};

const addMedication = async (req, res, next) => {
  try {
    const {
      patient_id,
      issue_name,
      medicine_name,
      dosage,
      timing_slot = 'Morning',
      reminder_time = '08:00',
      food_instruction = 'After food',
      source = req.user.role === 'doctor' ? 'doctor' : 'patient',
      notes = ''
    } = req.body;

    if (!medicine_name || !dosage || !issue_name) {
      return res.status(400).json({ error: 'issue_name, medicine_name, and dosage are required' });
    }

    const targetUserId =
      req.user.role === 'doctor' && patient_id ? parseInt(patient_id, 10) : req.user.id;

    const medication = await createMedicationPlan({
      user_id: targetUserId,
      issue_name: String(issue_name).trim().slice(0, 120),
      medicine_name: String(medicine_name).trim().slice(0, 120),
      dosage: String(dosage).trim().slice(0, 80),
      timing_slot: String(timing_slot).trim().slice(0, 40),
      reminder_time: String(reminder_time).trim().slice(0, 10),
      food_instruction: String(food_instruction).trim().slice(0, 40),
      source: ['doctor', 'patient', 'ai_suggestion'].includes(source) ? source : 'patient',
      notes: String(notes || '').trim().slice(0, 300)
    });

    res.status(201).json({ medication });
  } catch (error) {
    next(error);
  }
};

const logMedicationDose = async (req, res, next) => {
  try {
    const medId = parseInt(req.params.id, 10);
    const med = await getMedicationById(medId);
    if (!med) {
      return res.status(404).json({ error: 'Medication not found' });
    }
    if (req.user.role !== 'doctor' && med.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const status = req.body.status === 'skipped' ? 'skipped' : 'taken';
    const logDate = req.body.log_date || getTodayIso();
    const log = await upsertMedicationLog(medId, med.user_id, logDate, status);
    res.json({ log });
  } catch (error) {
    next(error);
  }
};

const removeMedication = async (req, res, next) => {
  try {
    const medId = parseInt(req.params.id, 10);
    const med = await getMedicationById(medId);
    if (!med) {
      return res.status(404).json({ error: 'Medication not found' });
    }
    if (req.user.role !== 'doctor' && med.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await deleteMedicationPlan(medId);
    res.json({ message: 'Medication removed' });
  } catch (error) {
    next(error);
  }
};

const getCheckins = async (req, res, next) => {
  try {
    const today = getTodayIso();
    if (req.user.role === 'doctor' && req.query.scope === 'all') {
      const checkins = await getRecentCheckinsAllPatients(20);
      return res.json({ checkins });
    }

    const checkins = await getCheckinsByUser(req.user.id, 14);
    const checkedInToday = checkins.some((c) => c.checkin_date === today);
    res.json({ today, checkedInToday, checkins });
  } catch (error) {
    next(error);
  }
};

const submitCheckin = async (req, res, next) => {
  try {
    const { issue_name = 'General Health', status, note = '' } = req.body;
    const allowedStatuses = ['Improved', 'Same', 'Worse'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'status must be Improved, Same, or Worse' });
    }

    const checkin = await createDailyCheckin({
      user_id: req.user.id,
      issue_name: String(issue_name).trim().slice(0, 120),
      checkin_date: getTodayIso(),
      status,
      note: String(note || '').trim().slice(0, 300)
    });

    res.status(201).json({ checkin });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMedications,
  addMedication,
  logMedicationDose,
  removeMedication,
  getCheckins,
  submitCheckin
};
