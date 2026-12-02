const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  registerForTour,
  listMyRegistrations,
  getRegistration,
  cancelRegistration,
} = require('../controllers/tourRegistrationController');

router.use(auth);

router.post('/', registerForTour);
router.get('/my', listMyRegistrations);
router.get('/:id', getRegistration);
router.put('/:id/cancel', cancelRegistration);

module.exports = router;