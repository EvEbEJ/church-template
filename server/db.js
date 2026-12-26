const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set to a PostgreSQL connection string.');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

module.exports = { pool };
