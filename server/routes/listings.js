const express = require('express');
const { createListingHandlers } = require('../controllers/listingsController');

function createListingRouter(database) {
  const router = express.Router();
  const { getListing, getListingDetail } = createListingHandlers(database);

  router.get('/:type/:slug', getListingDetail);
  router.get('/:type', getListing);
  return router;
}

module.exports = { createListingRouter };
