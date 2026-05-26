const path = require('path');
const fs = require('fs');
const knex = require('knex');
const config = require('../../knex/knexfile');

const env = process.env.NODE_ENV || 'development';
const cfg = config[env];

// Ensure data directory exists
const dbDir = path.dirname(cfg.connection.filename);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = knex(cfg);

// Enable foreign keys for SQLite
db.raw('PRAGMA foreign_keys = ON').catch(() => {});

module.exports = db;
