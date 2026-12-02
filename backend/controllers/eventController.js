const { searchEvents, getEventById, getCategories } = require('../services/eventService');

// GET /api/events?destination=&month=&category=&page=&limit=
const getEvents = async (req, res) => {
  try {
    const { destination, month, category, page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(10, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const query = {
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } },
      ],
    };
    if (destination) query.destination = destination;
    if (month) {
      const year = new Date().getFullYear();
      const start = new Date(year, Number(month) - 1, 1);
      const end = new Date(year, Number(month), 0, 23, 59, 59);
      query.date = { $gte: start, $lte: end };
    }
    if (category) query.category = category;

    const [events, total] = await Promise.all([
      searchEvents(destination, {
        month: month ? Number(month) : undefined,
        category: category || undefined,
        limit: limitNum,
        skip,
      }),
      require('../models/Event').countDocuments(query),
    ]);

    res.json({
      events,
      message: events.length ? 'Events retrieved successfully.' : 'No events found for the selected filters.',
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load events.' });
  }
};

// GET /api/events/:id
const getEvent = async (req, res) => {
  try {
    const event = await getEventById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    res.json({ event });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/events/categories?destination=
const getEventCategories = async (req, res) => {
  try {
    const { destination } = req.query;
    if (!destination) {
      return res.status(400).json({ message: 'destination query param is required' });
    }
    const categories = await getCategories(destination);
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getEvents, getEvent, getEventCategories };
