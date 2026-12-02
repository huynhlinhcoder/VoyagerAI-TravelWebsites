const Event = require('../models/Event');
const Destination = require('../models/Destination');

/**
 * T28 — Seasonal / festival proactive suggestions for the homepage.
 * Returns upcoming events for the current (or requested) month — never past events.
 * Clicking a result on the frontend should prefill CreateTrip with the destination.
 *
 * GET /api/home/seasonal?month=&limit=
 */
const getSeasonalSuggestions = async (req, res) => {
  try {
    const now = new Date();
    const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
    const limit = Math.min(Number(req.query.limit) || 12, 50);

    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({ message: 'month must be 1-12' });
    }

    const year = now.getFullYear();
    // If requesting a past month in the current year, roll to next year
    let rangeStart = new Date(year, month - 1, 1);
    let rangeEnd = new Date(year, month, 0, 23, 59, 59);

    if (month < now.getMonth() + 1) {
      rangeStart = new Date(year + 1, month - 1, 1);
      rangeEnd = new Date(year + 1, month, 0, 23, 59, 59);
    }

    // Never return past events — clamp start to now when viewing current month
    const effectiveStart = rangeStart < now ? now : rangeStart;

    const events = await Event.find({
      date: { $gte: effectiveStart, $lte: rangeEnd },
    })
      .populate('destination', 'name slug country coverImage photos')
      .sort({ date: 1 })
      .limit(limit)
      .lean();

    // Group by destination for a cleaner homepage feed
    const byDestination = {};
    for (const evt of events) {
      const destId = evt.destination?._id?.toString() || 'unknown';
      if (!byDestination[destId]) {
        byDestination[destId] = {
          destination: evt.destination,
          events: [],
        };
      }
      byDestination[destId].events.push({
        _id: evt._id,
        title: evt.title,
        date: evt.date,
        endDate: evt.endDate,
        category: evt.category,
        venue: evt.venue,
        posterUrl: evt.posterUrl || evt.coverImage,
        price: evt.price,
      });
    }

    res.json({
      month,
      year: rangeStart.getFullYear(),
      suggestions: Object.values(byDestination),
      totalEvents: events.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/home/featured-destinations
 * Lightweight destination list for homepage cards.
 */
const getFeaturedDestinations = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 8, 20);
    const destinations = await Destination.find()
      .select('name slug country coverImage photos description')
      .sort({ name: 1 })
      .limit(limit)
      .lean();

    res.json({ destinations });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getSeasonalSuggestions, getFeaturedDestinations };
