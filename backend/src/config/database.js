const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

let db = null;

const initializeDatabase = () => {
  try {
    const dbPath = path.join(__dirname, '../../database/health_wallet.db');
    const dbDir = path.dirname(dbPath);

    // Ensure database directory exists
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    // Create or connect to database
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Database connection error:', err);
        throw err;
      }
    });

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Read and execute schema
    const schemaPath = path.join(__dirname, '../../database/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Execute schema (split by semicolon and filter empty statements)
    const statements = schema
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    // Execute each statement synchronously
    statements.forEach((statement) => {
      db.run(statement, (err) => {
        if (err && !err.message.includes('already exists')) {
          console.error('Schema execution error:', err.message);
        }
      });
    });

    console.log('Database initialized successfully');
    return db;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

const getDatabase = () => {
  if (!db) {
    return initializeDatabase();
  }
  return db;
};

module.exports = {
  initializeDatabase,
  getDatabase
};
