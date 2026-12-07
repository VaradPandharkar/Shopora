import { assertProductionConfig } from '../config.js';
import { getDb } from './connection.js';
import { seedDatabase } from './seed.js';

assertProductionConfig();
const db = getDb();
seedDatabase(db);
console.log('Database initialized and seeded successfully.');
