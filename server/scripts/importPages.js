const fs = require('node:fs');
const path = require('node:path');
const { collectEditablePageText } = require('../utils/pageContent');

const pagesDirectory = path.join(__dirname, '../data/pages');

function importLegacyPages(database, { directory = pagesDirectory } = {}) {
  if (!database) throw new Error('A SQLite database connection is required.');
  const insertPage = database.prepare(`
    INSERT INTO editable_pages (slug, published_json)
    VALUES (?, ?)
    ON CONFLICT(slug) DO NOTHING
  `);
  const runImport = database.transaction(() => {
    let imported = 0;
    const filenames = fs.readdirSync(directory)
      .filter((filename) => /^[a-z0-9-]+\.json$/.test(filename))
      .sort();
    for (const filename of filenames) {
      const page = JSON.parse(fs.readFileSync(path.join(directory, filename), 'utf8'));
      const expectedSlug = filename.slice(0, -5);
      if (page.slug !== expectedSlug) {
        throw new Error(`Page file "${filename}" must use slug "${expectedSlug}".`);
      }
      collectEditablePageText(page);
      imported += insertPage.run(page.slug, JSON.stringify(page)).changes;
    }
    return imported;
  });
  return runImport();
}

module.exports = { importLegacyPages };

if (require.main === module) {
  require('dotenv').config();
  const { openDatabase } = require('../db');
  const { runMigrations } = require('./migrate');
  let database;
  try {
    database = openDatabase();
    runMigrations(database);
    const imported = importLegacyPages(database);
    console.log(`Imported ${imported} page${imported === 1 ? '' : 's'}.`);
  } catch (error) {
    console.error('Page import failed:', error.message);
    process.exitCode = 1;
  } finally {
    database?.close();
  }
}
