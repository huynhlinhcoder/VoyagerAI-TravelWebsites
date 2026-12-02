const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { validate, createReviewRules, mongoIdParam } = require('../middleware/validate');
const { createReview, listReviews, updateReview, deleteReview } = require('../controllers/reviewController');

router.get('/', listReviews);
router.post('/', auth, createReviewRules, validate, createReview);
router.put('/:id', auth, mongoIdParam, validate, updateReview);
router.delete('/:id', auth, mongoIdParam, validate, deleteReview);

module.exports = router;
