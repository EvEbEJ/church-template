require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { canonicalizePath, openDatabase, resolveDatabasePath } = require('../db');

async function createBackup(destinationArgument, databasePath = process.env.DATABASE_PATH) {
  if (!destinationArgument) {
    throw new Error('Provide a new backup file path, for example: npm run db:backup -- /secure/backups/church.sqlite3');
  }
  const sourcePath = resolveDatabasePath(databasePath);
  const destinationPath = canonicalizePath(path.resolve(process.cwd(), destinationArgument));
  if (!fs.existsSync(sourcePath)) throw new Error('DATABASE_PATH does not point to an existing database file.');
  if (sourcePath === destinationPath) throw new Error('Backup destination must differ from DATABASE_PATH.');
  if (!/\.(?:sqlite3?|db)$/i.test(destinationPath)) {
    throw new Error('Backup filename must end in .sqlite, .sqlite3, or .db.');
  }

  const resolvedWebDirectories = [
    path.resolve(__dirname, '../../client/public'),
    path.resolve(__dirname, '../../client/dist'),
  ];
  const isInWebDirectory = resolvedWebDirectories.some((directory) => {
    const relative = path.relative(directory, destinationPath);
    return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`));
  });
  if (isInWebDirectory) throw new Error('Backup destination must be outside client public and build directories.');
  if (fs.existsSync(destinationPath)) throw new Error('Backup destination already exists; choose a new path.');

  fs.mkdirSync(path.dirname(destinationPath), { recursive: true, mode: 0o700 });
  const reservation = fs.openSync(destinationPath, 'wx', 0o600);
  fs.closeSync(reservation);
  let database;
  let completed = false;
  try {
    database = openDatabase(databasePath);
    await database.backup(destinationPath);
    fs.chmodSync(destinationPath, 0o600);
    completed = true;
    console.log(`Created SQLite backup at ${destinationPath}`);
  } finally {
    database?.close();
    if (!completed) fs.rmSync(destinationPath, { force: true });
  }
}

if (require.main === module) {
  createBackup(process.argv[2])
    .catch((error) => {
      console.error('Database backup failed:', error.message);
      process.exitCode = 1;
    });
}

module.exports = { createBackup };
