const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireVerifiedEmail = require('../middleware/emailVerified');
const { tripLimiter } = require('../middleware/rateLimit');
const { validate, createTripRules, mongoIdParam } = require('../middleware/validate');
const {
  createTrip, getMyTrips, getTripById, updateTrip, deleteTrip,
  toggleFavorite, getPublicTrips, copyTrip, replan, compareOptions, exportTrip,
} = require('../controllers/tripController');

// Public routes (no auth)
router.get('/public', getPublicTrips);

// Protected routes
router.use(auth);

router.post('/', requireVerifiedEmail, tripLimiter, createTripRules, validate, createTrip);
router.post('/compare', requireVerifiedEmail, tripLimiter, compareOptions);
router.get('/', getMyTrips);
router.get('/:id', mongoIdParam, validate, getTripById);
router.get('/:id/export', mongoIdParam, validate, exportTrip);
router.put('/:id', requireVerifiedEmail, mongoIdParam, validate, updateTrip);
router.delete('/:id', requireVerifiedEmail, mongoIdParam, validate, deleteTrip);
router.post('/:id/favorite', requireVerifiedEmail, mongoIdParam, validate, toggleFavorite);
router.post('/:id/copy', requireVerifiedEmail, mongoIdParam, validate, copyTrip);
router.post('/:id/replan', requireVerifiedEmail, tripLimiter, mongoIdParam, validate, replan);

module.exports = router;
