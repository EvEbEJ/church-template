const express = require('express');
const rateLimit = require('express-rate-limit');
const { createSubmitHandler } = require('../controllers/contactController');

const router = express.Router();
const submissionLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please try again in 15 minutes.' },
});

router.post('/', submissionLimit, createSubmitHandler('contact'));

module.exports = router;
