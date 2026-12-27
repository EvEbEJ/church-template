const { applyPageTextEdits, collectEditablePageText } = require('../utils/pageContent');

const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function createPagesController(database) {
  function getPages(req, res) {
    const pages = database.prepare(`
      SELECT slug, published_json FROM editable_pages
      WHERE published_json IS NOT NULL
      ORDER BY slug
    `).all().map(({ slug, published_json }) => {
      const page = JSON.parse(published_json);
      return { slug, title: page.title };
    });
    return res.json(pages);
  }

  function getPage(req, res) {
    const { slug } = req.params;
    if (!validSlug.test(slug)) return res.status(404).json({ error: 'Not found' });
    const row = database.prepare(`
      SELECT published_json FROM editable_pages WHERE slug = ?
    `).get(slug);
    if (!row) return res.status(404).json({ error: 'Not found' });
    return res.json(JSON.parse(row.published_json));
  }

  return { getPage, getPages };
}

function createAdminPagesHandlers(database) {
  function getPages(req, res) {
    const items = database.prepare(`
      SELECT slug, published_json, draft_json FROM editable_pages ORDER BY slug
    `).all().map(({ slug, published_json, draft_json }) => {
      const page = JSON.parse(draft_json || published_json);
      return { slug, title: page.title, status: draft_json ? 'draft' : 'published' };
    });
    return res.json({ items });
  }

  function getPage(req, res) {
    const { slug } = req.params;
    if (!validSlug.test(slug)) return res.status(404).json({ error: 'Not found' });
    const row = database.prepare(`
      SELECT published_json, draft_json FROM editable_pages WHERE slug = ?
    `).get(slug);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const page = JSON.parse(row.draft_json || row.published_json);
    return res.json({
      page,
      fields: collectEditablePageText(page),
      status: row.draft_json ? 'draft' : 'published',
    });
  }

  function getPreview(req, res) {
    const { slug } = req.params;
    if (!validSlug.test(slug)) return res.status(404).json({ error: 'Not found' });
    const row = database.prepare(`
      SELECT draft_json FROM editable_pages WHERE slug = ? AND draft_json IS NOT NULL
    `).get(slug);
    if (!row) return res.status(404).json({ error: 'Draft not found' });
    return res.json({ page: JSON.parse(row.draft_json) });
  }

  function saveDraft(req, res, next) {
    const { slug } = req.params;
    if (!validSlug.test(slug)) return res.status(404).json({ error: 'Not found' });
    const row = database.prepare(`
      SELECT published_json, draft_json FROM editable_pages WHERE slug = ?
    `).get(slug);
    if (!row) return res.status(404).json({ error: 'Not found' });

    try {
      const sourcePage = JSON.parse(row.draft_json || row.published_json);
      const { page, errors } = applyPageTextEdits(sourcePage, req.body?.fields);
      if (Object.keys(errors).length) {
        return res.status(400).json({ error: 'Please correct the page text.', fields: errors });
      }
      database.prepare(`
        UPDATE editable_pages
        SET draft_json = ?, updated_at = CURRENT_TIMESTAMP
        WHERE slug = ?
      `).run(JSON.stringify(page), slug);
      return res.json({ page, fields: collectEditablePageText(page), status: 'draft' });
    } catch (error) {
      return next(error);
    }
  }

  function publishPage(req, res) {
    const { slug } = req.params;
    if (!validSlug.test(slug)) return res.status(404).json({ error: 'Not found' });
    const result = database.prepare(`
      UPDATE editable_pages
      SET published_json = draft_json, draft_json = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE slug = ? AND draft_json IS NOT NULL
    `).run(slug);
    if (!result.changes) return res.status(409).json({ error: 'Save a draft before publishing.' });
    return res.json({ status: 'published' });
  }

  return { getPage, getPages, getPreview, publishPage, saveDraft };
}

module.exports = { createAdminPagesHandlers, createPagesController };
