const express = require('express');
const { createPagesController } = require('../controllers/pagesController');

function createPagesRouter(database) {
  const router = express.Router();
  const { getPage, getPages } = createPagesController(database);

  router.get('/', getPages);
  router.get('/:slug', getPage);
  return router;
}

module.exports = { createPagesRouter };
