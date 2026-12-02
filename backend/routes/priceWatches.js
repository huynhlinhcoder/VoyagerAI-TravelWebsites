const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { validate, mongoIdParam } = require('../middleware/validate');
const {
  createWatch,
  listMyWatches,
  getWatch,
  updateWatch,
  deleteWatch,
} = require('../controllers/priceWatchController');

router.use(auth);

router.post('/', createWatch);
router.get('/', listMyWatches);
router.get('/:id', mongoIdParam, validate, getWatch);
router.put('/:id', mongoIdParam, validate, updateWatch);
router.delete('/:id', mongoIdParam, validate, deleteWatch);

module.exports = router;
