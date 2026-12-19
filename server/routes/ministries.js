const express = require('express');
const { getMinistries } = require('../controllers/ministriesController');

const router = express.Router();

router.get('/', getMinistries);

module.exports = router;
