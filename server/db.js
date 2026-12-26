const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const webDirectories = [
  path.resolve(__dirname, '../client/public'),
  path.resolve(__dirname, '../client/dist'),
];

function isWithinDirectory(candidate, directory) {
  const relative = path.relative(directory, candidate);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

function canonicalizePath(candidate) {
  let existing = path.resolve(candidate);
  const suffix = [];
  while (!fs.existsSync(existing)) {
    const parent = path.dirname(existing);
    if (parent === existing) break;
    suffix.unshift(path.basename(existing));
    existing = parent;
  }
  return path.resolve(fs.realpathSync(existing), ...suffix);
}

function resolveDatabasePath(databasePath = process.env.DATABASE_PATH) {
  if (typeof databasePath !== 'string' || !databasePath.trim()) {
    throw new Error('DATABASE_PATH must be set to a SQLite database file path.');
  }

  const resolvedPath = canonicalizePath(path.resolve(__dirname, databasePath));
  if (webDirectories.some((directory) => isWithinDirectory(resolvedPath, directory))) {
    throw new Error('DATABASE_PATH must be outside client public and build directories.');
  }
  return resolvedPath;
}

function openDatabase(databasePath = process.env.DATABASE_PATH) {
  const resolvedPath = resolveDatabasePath(databasePath);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true, mode: 0o700 });

  const database = new Database(resolvedPath);
  try {
    database.pragma('foreign_keys = ON');
    database.pragma('journal_mode = WAL');
    database.pragma('busy_timeout = 5000');
    fs.chmodSync(resolvedPath, 0o600);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

module.exports = { canonicalizePath, openDatabase, resolveDatabasePath };
