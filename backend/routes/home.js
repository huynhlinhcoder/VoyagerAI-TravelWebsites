const express = require('express');
const router = express.Router();
const {
  getSeasonalSuggestions,
  getFeaturedDestinations,
} = require('../controllers/homeController');

// Public homepage endpoints (T28)
router.get('/seasonal', getSeasonalSuggestions);
router.get('/featured-destinations', getFeaturedDestinations);

module.exports = router;
