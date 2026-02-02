#!/usr/bin/env node

/**
 * Database initialization script
 * Run with: npm run init-db
 */

require('dotenv').config();
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('Created data directory');
}

const { initializeDatabase } = require('../models/database');

console.log('Initializing database...');
initializeDatabase();
console.log('Database initialization complete!');
