const sermons = require('../data/sermons.json');
const posts = require('../data/posts.json');
const events = require('../data/events.json');
const staff = require('../data/staff.json');
const { getDetail, queryListing } = require('../utils/listingQuery');

const listings = { sermons, posts, events, staff };
const detailTypes = { sermons, posts, events };

function getListing(req, res) {
  const { type } = req.params;
  if (!Object.hasOwn(listings, type)) {
    return res.status(404).json({ error: 'Not found' });
  }
  return res.json(queryListing(listings[type], type, req.query));
}

function getListingDetail(req, res) {
  const { type, slug } = req.params;
  if (!Object.hasOwn(detailTypes, type)) {
    return res.status(404).json({ error: 'Not found' });
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return res.status(404).json({ error: 'Not found' });
  }

  const detail = getDetail(detailTypes[type], type, slug);
  if (!detail) {
    return res.status(404).json({ error: 'Not found' });
  }
  return res.json(detail);
}

module.exports = { getListing, getListingDetail };
