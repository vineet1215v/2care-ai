#!/usr/bin/env node

/**
 * Database initialization script
 * Run with: npm run init-db
 */

require('dotenv').config();
const { initializeDatabase } = require('./database');

try {
  console.log('Initializing database...');
  initializeDatabase();
  console.log('Database setup complete!');
  process.exit(0);
} catch (error) {
  console.error('Failed to initialize database:', error);
  process.exit(1);
}
