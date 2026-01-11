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
const createUser = async (email, password_hash, full_name) => {
  const result = await runAsync(
    'INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?)',
    [email, password_hash, full_name]
  );
  return getUserById(result.lastID);
};

const getUserByEmail = async (email) => {
  return getAsync('SELECT * FROM users WHERE email = ?', [email]);
};

const getUserById = async (id) => {
  return getAsync('SELECT id, email, full_name, created_at FROM users WHERE id = ?', [id]);
};

const searchUserByEmail = async (email) => {
  return getAsync('SELECT id, email, full_name FROM users WHERE email = ?', [email]);
};

module.exports = {
  createUser,
  getUserByEmail,
  getUserById,
  searchUserByEmail
};
