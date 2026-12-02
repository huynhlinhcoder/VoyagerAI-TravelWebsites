const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const {
  createBooking,
  listMyBookings,
  listIncomingBookings,
  getBooking,
  respondToBooking,
  cancelBooking,
  completeBooking,
} = require('../controllers/guideBookingController');

router.use(auth);

// Traveller side (trip owner) — booking parties only, no admin bypass
router.post('/', createBooking);
router.get('/my', listMyBookings);
// Guide side
router.get('/incoming', requireRole('guide'), listIncomingBookings);
router.get('/:id', getBooking);
router.put('/:id/respond', requireRole('guide'), respondToBooking);
router.put('/:id/cancel', cancelBooking);
router.put('/:id/complete', requireRole('guide'), completeBooking);

module.exports = router;
