const express = require('express');
const router = express.Router();
const Destination = require('../models/Destination');

// GET /api/destinations
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { country: { $regex: search, $options: 'i' } },
      ];
    }

    const destinations = await Destination.find(query)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Destination.countDocuments(query);

    res.json({ destinations, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/destinations/:slug
router.get('/:slug', async (req, res) => {
  try {
    const destination = await Destination.findOne({ slug: req.params.slug });
    if (!destination) return res.status(404).json({ message: 'Destination not found' });
    res.json({ destination });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
