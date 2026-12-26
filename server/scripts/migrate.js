const fs = require('node:fs');
const path = require('node:path');

const migrationsDirectory = path.join(__dirname, '../migrations');

function runMigrations(database, { directory = migrationsDirectory } = {}) {
  if (!database) throw new Error('A SQLite database connection is required.');

  const migrations = fs.readdirSync(directory)
    .filter((filename) => /^\d+_[a-z0-9_-]+\.sql$/.test(filename))
    .sort()
    .map((filename) => ({
      filename,
      sql: fs.readFileSync(path.join(directory, filename), 'utf8'),
    }));

  const appliedMigrations = database.transaction(() => {
    database.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const applied = new Set(
      database.prepare('SELECT name FROM schema_migrations').all().map((row) => row.name),
    );
    const pending = [];

    for (const migration of migrations) {
      if (applied.has(migration.filename)) continue;
      database.exec(migration.sql);
      database.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(migration.filename);
      pending.push(migration.filename);
    }
    return pending;
  })();

  for (const filename of appliedMigrations) console.log(`Applied migration ${filename}`);
  return appliedMigrations;
}

module.exports = { runMigrations };

if (require.main === module) {
  require('dotenv').config();
  const { openDatabase } = require('../db');
  let database;
  try {
    database = openDatabase();
    runMigrations(database);
  } catch (error) {
    console.error('Database migrations failed:', error.message);
    process.exitCode = 1;
  } finally {
    database?.close();
  }
}
