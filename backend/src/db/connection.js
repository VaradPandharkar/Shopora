import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';
import { initializeSchema } from './schema.js';

let dbInstance = null;

/**
 * Opens or returns the singleton SQLite database connection.
 * Configures foreign keys and WAL journal mode (for file-backed databases).
 * @param {string} [customPath] - Optional override path (e.g. ':memory:' for tests).
 * @returns {DatabaseSync}
 */
export function createDatabase(customPath = config.dbPath) {
  if (customPath !== ':memory:') {
    fs.mkdirSync(path.dirname(customPath), { recursive: true });
  }

  const db = new DatabaseSync(customPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (customPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  initializeSchema(db);
  return db;
}

export function getDb() {
  if (!dbInstance) {
    dbInstance = createDatabase(config.dbPath);
  }
  return dbInstance;
}

export function setDb(db) {
  dbInstance = db;
}
