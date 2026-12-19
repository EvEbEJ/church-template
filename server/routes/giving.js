const express = require('express');
const { getGiving } = require('../controllers/givingController');

const router = express.Router();

router.get('/', getGiving);

module.exports = router;
