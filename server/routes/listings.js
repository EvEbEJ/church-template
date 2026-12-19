const express = require('express');
const { getListing, getListingDetail } = require('../controllers/listingsController');

const router = express.Router();

router.get('/:type/:slug', getListingDetail);
router.get('/:type', getListing);

module.exports = router;
