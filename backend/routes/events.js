const express = require('express');
const router = express.Router();
const { getEvents, getEvent, getEventCategories } = require('../controllers/eventController');

router.get('/categories', getEventCategories);
router.get('/:id', getEvent);
router.get('/', getEvents);

module.exports = router;
