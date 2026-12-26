require('dotenv').config();
const fs = require('node:fs/promises');
const path = require('node:path');
const { pool } = require('../db');

const migrationsDirectory = path.join(__dirname, '../migrations');
const migrationLockId = 684219305;

async function runMigrations(database = pool) {
  const client = await database.connect();
  let locked = false;

  try {
    await client.query('SELECT pg_advisory_lock($1::bigint)', [migrationLockId]);
    locked = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const applied = new Set(
      (await client.query('SELECT name FROM schema_migrations')).rows.map((row) => row.name),
    );
    const files = (await fs.readdir(migrationsDirectory))
      .filter((filename) => /^\d+_[a-z0-9_-]+\.sql$/.test(filename))
      .sort();

    for (const filename of files) {
      if (applied.has(filename)) continue;
      const migration = await fs.readFile(path.join(migrationsDirectory, filename), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(migration);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [filename]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
      console.log(`Applied migration ${filename}`);
    }
  } finally {
    try {
      if (locked) await client.query('SELECT pg_advisory_unlock($1::bigint)', [migrationLockId]);
    } catch (error) {
      client.release(error);
      throw error;
    }
    client.release();
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => pool.end())
    .catch(async (error) => {
      console.error('Database migrations failed:', error.message);
      await pool.end();
      process.exitCode = 1;
    });
}

module.exports = { runMigrations };
