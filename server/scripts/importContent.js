const fs = require('node:fs');
const path = require('node:path');
const { validateContent } = require('../utils/contentValidation');

const dataDirectory = path.join(__dirname, '../data');
const importTypes = ['sermons', 'posts'];

function importLegacyContent(database, { directory = dataDirectory } = {}) {
  if (!database) throw new Error('A SQLite database connection is required.');
  const importItems = database.prepare(`
    INSERT INTO content_items (type, slug, status, source, content_json)
    VALUES (?, ?, 'published', 'imported', ?)
    ON CONFLICT(type, slug) DO NOTHING
  `);
  const runImport = database.transaction(() => {
    let imported = 0;
    for (const type of importTypes) {
      const items = JSON.parse(fs.readFileSync(path.join(directory, `${type}.json`), 'utf8'));
      if (!Array.isArray(items)) throw new Error(`${type}.json must contain an array.`);
      for (const item of items) {
        const { errors } = validateContent(type, item);
        if (Object.keys(errors).length) {
          throw new Error(`Invalid ${type} import item "${item?.slug || 'unknown'}": ${JSON.stringify(errors)}`);
        }
        imported += importItems.run(type, item.slug, JSON.stringify(item)).changes;
      }
    }
    return imported;
  });
  return runImport();
}

module.exports = { importLegacyContent };

if (require.main === module) {
  require('dotenv').config();
  const { openDatabase } = require('../db');
  const { runMigrations } = require('./migrate');
  let database;
  try {
    database = openDatabase();
    runMigrations(database);
    const imported = importLegacyContent(database);
    console.log(`Imported ${imported} content item${imported === 1 ? '' : 's'}.`);
  } catch (error) {
    console.error('Content import failed:', error.message);
    process.exitCode = 1;
  } finally {
    database?.close();
  }
}
