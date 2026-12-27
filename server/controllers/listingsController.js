const { getDetail, queryListing } = require('../utils/listingQuery');
const { validateBody } = require('../utils/contentValidation');

const events = require('../data/events.json');
const staff = require('../data/staff.json');

for (const event of events) {
  if (event.body && !validateBody(event.body)) {
    throw new Error(`Event "${event.slug}" contains invalid body paragraphs.`);
  }
}

function publicContent(database, type) {
  return database.prepare(`
    SELECT content_json FROM content_items
    WHERE type = ? AND status = 'published'
  `).all(type).map(({ content_json }) => JSON.parse(content_json));
}

function createListingHandlers(database) {
  function getListing(req, res) {
    const { type } = req.params;
    if (type === 'sermons' || type === 'posts') {
      return res.json(queryListing(publicContent(database, type), type, req.query));
    }
    if (type !== 'events' && type !== 'staff') {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json(queryListing(type === 'events' ? events : staff, type, req.query));
  }

  function getListingDetail(req, res) {
    const { type, slug } = req.params;
    if (!['sermons', 'posts', 'events'].includes(type)) {
      return res.status(404).json({ error: 'Not found' });
    }
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return res.status(404).json({ error: 'Not found' });
    }

    const items = type === 'events' ? events : publicContent(database, type);
    const detail = getDetail(items, type, slug);
    if (!detail) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json(detail);
  }

  return { getListing, getListingDetail };
}

module.exports = { createListingHandlers };
