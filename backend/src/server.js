import { createApp } from './app.js';
import { assertProductionConfig, config } from './config.js';
import { getDb } from './db/connection.js';
import { seedDatabase } from './db/seed.js';

assertProductionConfig();
const db = getDb();
seedDatabase(db);

const app = createApp();
app.listen(config.port, () => {
  console.log(`E-Commerce API server listening on http://localhost:${config.port}`);
});
