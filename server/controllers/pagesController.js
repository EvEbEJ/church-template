const fs = require('node:fs/promises');
const path = require('node:path');

const pagesDirectory = path.join(__dirname, '../data/pages');
const validSlug = /^[a-z0-9-]+$/;

async function getPages(req, res, next) {
  try {
    const filenames = (await fs.readdir(pagesDirectory))
      .filter((filename) => filename.endsWith('.json'))
      .sort();
    const pages = await Promise.all(filenames.map(async (filename) => {
      const page = JSON.parse(await fs.readFile(path.join(pagesDirectory, filename), 'utf8'));
      return { slug: page.slug, title: page.title };
    }));
    return res.json(pages);
  } catch (error) {
    return next(error);
  }
}

async function getPage(req, res, next) {
  const { slug } = req.params;
  if (!validSlug.test(slug)) {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    const filePath = path.join(pagesDirectory, `${slug}.json`);
    const page = JSON.parse(await fs.readFile(filePath, 'utf8'));
    return res.json(page);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.status(404).json({ error: 'Not found' });
    }
    return next(error);
  }
}

module.exports = { getPage, getPages };
