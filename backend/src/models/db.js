/**
 * Database Query Functions (Data Access Layer)
 * Using sqlite3 with promisified wrapper
 */

const { getDatabase } = require('../config/database');

// Promisify database methods for cleaner async/await usage
const runAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

const getAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const allAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
};

// User queries
const createUser = async (email, password_hash, full_name, role = 'patient') => {
  const result = await runAsync(
    'INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
    [email, password_hash, full_name, role]
  );
  return getUserById(result.lastID);
};

const getUserByEmail = async (email) => {
  return getAsync('SELECT * FROM users WHERE email = ?', [email]);
};

const getUserById = async (id) => {
  return getAsync('SELECT id, email, full_name, role, created_at FROM users WHERE id = ?', [id]);
};

const searchUserByEmail = async (email) => {
  return getAsync('SELECT id, email, full_name, role FROM users WHERE email = ?', [email]);
};

// Filter clause builder for reports
const buildReportFilters = (filters = {}, alias = 'r') => {
  const clauses = [];
  const params = [];

  if (filters.report_type) {
    clauses.push(`${alias}.report_type = ?`);
    params.push(filters.report_type);
  }
  if (filters.start_date) {
    clauses.push(`${alias}.report_date >= ?`);
    params.push(filters.start_date);
  }
  if (filters.end_date) {
    clauses.push(`${alias}.report_date <= ?`);
    params.push(filters.end_date);
  }
  if (filters.vital_type) {
    clauses.push(`EXISTS (SELECT 1 FROM vitals v WHERE v.report_id = ${alias}.id AND v.vital_type = ?)`);
    params.push(filters.vital_type);
  }

  return {
    sql: clauses.length > 0 ? ` AND ${clauses.join(' AND ')}` : '',
    params
  };
};

// Report queries
const createReport = async (user_id, title, report_type, file_path, file_type, report_date) => {
  const result = await runAsync(
    `INSERT INTO reports (user_id, title, report_type, file_path, file_type, report_date)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [user_id, title, report_type, file_path, file_type, report_date]
  );
  return getReportById(result.lastID);
};

const getReportById = async (id) => {
  return getAsync('SELECT * FROM reports WHERE id = ?', [id]);
};

const getReportsByUserId = async (user_id, filters = {}, pagination = { limit: 20, offset: 0 }) => {
  const { sql: filterSql, params: filterParams } = buildReportFilters(filters, 'r');
  return allAsync(
    `SELECT r.* FROM reports r
     WHERE r.user_id = ?${filterSql}
     ORDER BY r.report_date DESC, r.uploaded_at DESC
     LIMIT ? OFFSET ?`,
    [user_id, ...filterParams, pagination.limit, pagination.offset]
  );
};

const getSharedReports = async (user_id, filters = {}, pagination = { limit: 20, offset: 0 }) => {
  const { sql: filterSql, params: filterParams } = buildReportFilters(filters, 'r');
  return allAsync(
    `SELECT r.*, u.full_name AS shared_by_name, sa.shared_at, sa.expires_at
     FROM shared_access sa
     JOIN reports r ON r.id = sa.report_id
     JOIN users u ON u.id = sa.owner_id
     WHERE sa.shared_with_user_id = ?
       AND (sa.expires_at IS NULL OR datetime(sa.expires_at) > datetime('now'))${filterSql}
     ORDER BY r.report_date DESC, r.uploaded_at DESC
     LIMIT ? OFFSET ?`,
    [user_id, ...filterParams, pagination.limit, pagination.offset]
  );
};

const countUserReports = async (user_id, filters = {}) => {
  const { sql: filterSql, params: filterParams } = buildReportFilters(filters, 'r');
  const row = await getAsync(
    `SELECT COUNT(*) AS count FROM reports r WHERE r.user_id = ?${filterSql}`,
    [user_id, ...filterParams]
  );
  return row ? row.count : 0;
};

const countSharedReports = async (user_id, filters = {}) => {
  const { sql: filterSql, params: filterParams } = buildReportFilters(filters, 'r');
  const row = await getAsync(
    `SELECT COUNT(*) AS count
     FROM shared_access sa
     JOIN reports r ON r.id = sa.report_id
     WHERE sa.shared_with_user_id = ?
       AND (sa.expires_at IS NULL OR datetime(sa.expires_at) > datetime('now'))${filterSql}`,
    [user_id, ...filterParams]
  );
  return row ? row.count : 0;
};

const deleteReport = async (id) => {
  return runAsync('DELETE FROM reports WHERE id = ?', [id]);
};

const checkUserHasReportAccess = async (user_id, report_id) => {
  const row = await getAsync(
    `SELECT 1 AS has_access
     FROM reports r
     WHERE r.id = ? AND (
       r.user_id = ? OR EXISTS (
         SELECT 1 FROM shared_access sa
         WHERE sa.report_id = r.id
           AND sa.shared_with_user_id = ?
           AND (sa.expires_at IS NULL OR datetime(sa.expires_at) > datetime('now'))
       )
     )`,
    [report_id, user_id, user_id]
  );
  return Boolean(row);
};

// Vital queries
const createVital = async (report_id, vital_type, value, unit, recorded_at) => {
  const result = await runAsync(
    `INSERT INTO vitals (report_id, vital_type, value, unit, recorded_at)
     VALUES (?, ?, ?, ?, ?)`,
    [report_id, vital_type, value, unit, recorded_at]
  );
  return getAsync('SELECT * FROM vitals WHERE id = ?', [result.lastID]);
};

const getVitalsByReportId = async (report_id) => {
  return allAsync('SELECT * FROM vitals WHERE report_id = ? ORDER BY id ASC', [report_id]);
};

const getVitalTypes = async (user_id) => {
  return allAsync(
    `SELECT
       v.vital_type,
       COUNT(*) AS count,
       (SELECT v2.value FROM vitals v2
        JOIN reports r2 ON r2.id = v2.report_id
        WHERE v2.vital_type = v.vital_type AND r2.user_id = ?
        ORDER BY v2.recorded_at DESC, v2.id DESC LIMIT 1) AS latest_value,
       (SELECT v2.unit FROM vitals v2
        JOIN reports r2 ON r2.id = v2.report_id
        WHERE v2.vital_type = v.vital_type AND r2.user_id = ?
        ORDER BY v2.recorded_at DESC, v2.id DESC LIMIT 1) AS latest_unit,
       MAX(v.recorded_at) AS latest_date
     FROM vitals v
     JOIN reports r ON r.id = v.report_id
     WHERE r.user_id = ?
     GROUP BY v.vital_type
     ORDER BY latest_date DESC`,
    [user_id, user_id, user_id]
  );
};

const getVitalTrends = async (user_id, vital_type, dateFilters = {}) => {
  const clauses = ['r.user_id = ?', 'v.vital_type = ?'];
  const params = [user_id, vital_type];

  if (dateFilters.start_date) {
    clauses.push('v.recorded_at >= ?');
    params.push(dateFilters.start_date);
  }
  if (dateFilters.end_date) {
    clauses.push('v.recorded_at <= ?');
    params.push(dateFilters.end_date);
  }

  return allAsync(
    `SELECT v.value, v.unit, v.recorded_at, v.report_id, r.title AS report_title
     FROM vitals v
     JOIN reports r ON r.id = v.report_id
     WHERE ${clauses.join(' AND ')}
     ORDER BY v.recorded_at ASC, v.id ASC`,
    params
  );
};

// Shared access queries
const createSharedAccess = async (report_id, owner_id, shared_with_user_id, expires_at = null) => {
  const result = await runAsync(
    `INSERT INTO shared_access (report_id, owner_id, shared_with_user_id, expires_at)
     VALUES (?, ?, ?, ?)`,
    [report_id, owner_id, shared_with_user_id, expires_at]
  );
  return getSharedAccessById(result.lastID);
};

const getSharedAccessById = async (share_id) => {
  return getAsync('SELECT * FROM shared_access WHERE id = ?', [share_id]);
};

const getSharedAccessByReportId = async (report_id) => {
  return allAsync(
    `SELECT sa.*, u.email, u.full_name
     FROM shared_access sa
     JOIN users u ON u.id = sa.shared_with_user_id
     WHERE sa.report_id = ?
     ORDER BY sa.shared_at DESC`,
    [report_id]
  );
};

const checkExistingShare = async (report_id, shared_with_user_id) => {
  return getAsync(
    'SELECT * FROM shared_access WHERE report_id = ? AND shared_with_user_id = ?',
    [report_id, shared_with_user_id]
  );
};

const deleteSharedAccess = async (share_id) => {
  return runAsync('DELETE FROM shared_access WHERE id = ?', [share_id]);
};

// Doctor-only cross-patient queries
const getAllReportsForDoctor = async (filters = {}, pagination = { limit: 20, offset: 0 }) => {
  const { sql: filterSql, params: filterParams } = buildReportFilters(filters, 'r');
  return allAsync(
    `SELECT r.*, u.full_name AS patient_name, u.email AS patient_email
     FROM reports r
     JOIN users u ON u.id = r.user_id
     WHERE 1=1${filterSql}
     ORDER BY r.report_date DESC, r.uploaded_at DESC
     LIMIT ? OFFSET ?`,
    [...filterParams, pagination.limit, pagination.offset]
  );
};

const countAllReportsForDoctor = async (filters = {}) => {
  const { sql: filterSql, params: filterParams } = buildReportFilters(filters, 'r');
  const row = await getAsync(
    `SELECT COUNT(*) AS count FROM reports r WHERE 1=1${filterSql}`,
    filterParams
  );
  return row ? row.count : 0;
};

const getAllPatients = async () => {
  return allAsync(
    `SELECT
       u.id,
       u.full_name,
       u.email,
       u.created_at,
       COUNT(DISTINCT r.id) AS reports_count,
       COUNT(DISTINCT v.id) AS vitals_count,
       MAX(r.uploaded_at) AS latest_upload
     FROM users u
     LEFT JOIN reports r ON r.user_id = u.id
     LEFT JOIN vitals v ON v.report_id = r.id
     WHERE u.role = 'patient'
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );
};

const getAllVitalTypes = async () => {
  return allAsync(
    `SELECT
       v.vital_type,
       COUNT(*) AS count,
       (SELECT v2.value FROM vitals v2
        WHERE v2.vital_type = v.vital_type
        ORDER BY v2.recorded_at DESC, v2.id DESC LIMIT 1) AS latest_value,
       (SELECT v2.unit FROM vitals v2
        WHERE v2.vital_type = v.vital_type
        ORDER BY v2.recorded_at DESC, v2.id DESC LIMIT 1) AS latest_unit,
       MAX(v.recorded_at) AS latest_date
     FROM vitals v
     GROUP BY v.vital_type
     ORDER BY latest_date DESC`
  );
};

const getAllVitalTrends = async (vital_type, dateFilters = {}) => {
  const clauses = ['v.vital_type = ?'];
  const params = [vital_type];

  if (dateFilters.start_date) {
    clauses.push('v.recorded_at >= ?');
    params.push(dateFilters.start_date);
  }
  if (dateFilters.end_date) {
    clauses.push('v.recorded_at <= ?');
    params.push(dateFilters.end_date);
  }

  return allAsync(
    `SELECT v.value, v.unit, v.recorded_at, v.report_id, r.title AS report_title, u.full_name AS patient_name
     FROM vitals v
     JOIN reports r ON r.id = v.report_id
     JOIN users u ON u.id = r.user_id
     WHERE ${clauses.join(' AND ')}
     ORDER BY v.recorded_at ASC, v.id ASC`,
    params
  );
};

// Report image annotation queries
const createAnnotation = async (report_id, user_id, label, severity, note, x_pct, y_pct, w_pct = 0, h_pct = 0) => {
  const result = await runAsync(
    `INSERT INTO report_annotations (report_id, user_id, label, severity, note, x_pct, y_pct, w_pct, h_pct)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [report_id, user_id, label, severity, note || '', x_pct, y_pct, w_pct || 0, h_pct || 0]
  );
  return getAsync(
    `SELECT a.*, u.full_name AS author_name, u.role AS author_role
     FROM report_annotations a
     JOIN users u ON u.id = a.user_id
     WHERE a.id = ?`,
    [result.lastID]
  );
};

const getAnnotationsByReportId = async (report_id) => {
  return allAsync(
    `SELECT a.*, u.full_name AS author_name, u.role AS author_role
     FROM report_annotations a
     JOIN users u ON u.id = a.user_id
     WHERE a.report_id = ?
     ORDER BY a.created_at ASC, a.id ASC`,
    [report_id]
  );
};

const getAnnotationById = async (annotation_id) => {
  return getAsync('SELECT * FROM report_annotations WHERE id = ?', [annotation_id]);
};

const deleteAnnotation = async (annotation_id) => {
  return runAsync('DELETE FROM report_annotations WHERE id = ?', [annotation_id]);
};

// Medication schedule & log queries
const createMedicationPlan = async ({
  user_id,
  issue_name,
  medicine_name,
  dosage,
  timing_slot = 'Morning',
  reminder_time = '08:00',
  food_instruction = 'After food',
  source = 'patient',
  notes = ''
}) => {
  const result = await runAsync(
    `INSERT INTO medication_plans
       (user_id, issue_name, medicine_name, dosage, timing_slot, reminder_time, food_instruction, source, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [user_id, issue_name, medicine_name, dosage, timing_slot, reminder_time, food_instruction, source, notes]
  );
  return getAsync('SELECT * FROM medication_plans WHERE id = ?', [result.lastID]);
};

const getMedicationPlansByUser = async (user_id, logDate) => {
  return allAsync(
    `SELECT
       m.*,
       l.status AS today_status,
       l.taken_at AS today_taken_at
     FROM medication_plans m
     LEFT JOIN medication_logs l
       ON l.medication_id = m.id AND l.log_date = ?
     WHERE m.user_id = ? AND m.active = 1
     ORDER BY m.reminder_time ASC, m.id ASC`,
    [logDate, user_id]
  );
};

const getMedicationById = async (id) => {
  return getAsync('SELECT * FROM medication_plans WHERE id = ?', [id]);
};

const deleteMedicationPlan = async (id) => {
  return runAsync('DELETE FROM medication_plans WHERE id = ?', [id]);
};

const upsertMedicationLog = async (medication_id, user_id, log_date, status = 'taken') => {
  await runAsync(
    `INSERT INTO medication_logs (medication_id, user_id, log_date, status, taken_at)
     VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(medication_id, log_date)
     DO UPDATE SET status = excluded.status, taken_at = CURRENT_TIMESTAMP`,
    [medication_id, user_id, log_date, status]
  );
  return getAsync(
    'SELECT * FROM medication_logs WHERE medication_id = ? AND log_date = ?',
    [medication_id, log_date]
  );
};

// Daily health check-in queries
const createDailyCheckin = async ({ user_id, issue_name, checkin_date, status, note = '' }) => {
  const result = await runAsync(
    `INSERT INTO daily_checkins (user_id, issue_name, checkin_date, status, note)
     VALUES (?, ?, ?, ?, ?)`,
    [user_id, issue_name, checkin_date, status, note]
  );
  return getAsync('SELECT * FROM daily_checkins WHERE id = ?', [result.lastID]);
};

const getCheckinsByUser = async (user_id, limit = 14) => {
  return allAsync(
    `SELECT * FROM daily_checkins
     WHERE user_id = ?
     ORDER BY checkin_date DESC, id DESC
     LIMIT ?`,
    [user_id, limit]
  );
};

const getRecentCheckinsAllPatients = async (limit = 15) => {
  return allAsync(
    `SELECT c.*, u.full_name AS patient_name, u.email AS patient_email
     FROM daily_checkins c
     JOIN users u ON u.id = c.user_id
     ORDER BY c.created_at DESC, c.id DESC
     LIMIT ?`,
    [limit]
  );
};

module.exports = {
  createUser,
  getUserByEmail,
  getUserById,
  searchUserByEmail,
  createReport,
  getReportById,
  getReportsByUserId,
  getSharedReports,
  getAllReportsForDoctor,
  countAllReportsForDoctor,
  getAllPatients,
  getAllVitalTypes,
  getAllVitalTrends,
  deleteReport,
  countUserReports,
  countSharedReports,
  checkUserHasReportAccess,
  createVital,
  getVitalsByReportId,
  getVitalTypes,
  getVitalTrends,
  createSharedAccess,
  getSharedAccessByReportId,
  deleteSharedAccess,
  getSharedAccessById,
  checkExistingShare,
  createAnnotation,
  getAnnotationsByReportId,
  getAnnotationById,
  deleteAnnotation,
  createMedicationPlan,
  getMedicationPlansByUser,
  getMedicationById,
  deleteMedicationPlan,
  upsertMedicationLog,
  createDailyCheckin,
  getCheckinsByUser,
  getRecentCheckinsAllPatients
};
