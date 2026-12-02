const Destination = require('../../models/Destination');
const Place = require('../../models/Place');

// GET /api/admin/destinations
const listDestinations = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const destinations = await Destination.find()
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Destination.countDocuments();
    res.json({ destinations, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/admin/destinations
const createDestination = async (req, res) => {
  try {
    const { name, slug, country, region, description, coverImage, timezone, center } = req.body;
    if (!name || !slug || !country) {
      return res.status(400).json({ message: 'name, slug, and country are required' });
    }
    const destination = await Destination.create({
      name, slug, country, region, description, coverImage, timezone, center,
    });
    res.status(201).json({ destination });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Slug already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/destinations/:id
const updateDestination = async (req, res) => {
  try {
    const destination = await Destination.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!destination) return res.status(404).json({ message: 'Destination not found' });
    res.json({ destination });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Slug already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/destinations/:id
const deleteDestination = async (req, res) => {
  try {
    const destination = await Destination.findByIdAndDelete(req.params.id);
    if (!destination) return res.status(404).json({ message: 'Destination not found' });
    res.json({ message: 'Destination deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/places?destination=
const listPlaces = async (req, res) => {
  try {
    const { destination, page = 1, limit = 20 } = req.query;
    const query = destination ? { destination } : {};
    const places = await Place.find(query)
      .populate('destination', 'name slug')
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Place.countDocuments(query);
    res.json({ places, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/admin/places
const createPlace = async (req, res) => {
  try {
    const place = await Place.create(req.body);
    res.status(201).json({ place });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/places/:id
const updatePlace = async (req, res) => {
  try {
    const place = await Place.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!place) return res.status(404).json({ message: 'Place not found' });
    res.json({ place });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/places/:id
const deletePlace = async (req, res) => {
  try {
    const place = await Place.findByIdAndDelete(req.params.id);
    if (!place) return res.status(404).json({ message: 'Place not found' });
    res.json({ message: 'Place deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  listDestinations, createDestination, updateDestination, deleteDestination,
  listPlaces, createPlace, updatePlace, deletePlace,
};
