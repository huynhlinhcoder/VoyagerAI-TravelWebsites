const Event = require('../models/Event');
const Destination = require('../models/Destination');

const CACHE_TTL_DAYS = 14;

/**
 * Search events by destination and filters.
 * Checks Mongo cache first, falls back to external sources.
 */
const searchEvents = async (destinationId, options = {}) => {
  const { month, category, limit = 10, skip = 0, forceRefresh = false } = options;

  const query = {
    $or: [
      { expiresAt: { $exists: false } },
      { expiresAt: null },
      { expiresAt: { $gt: new Date() } },
    ],
  };
  if (destinationId) query.destination = destinationId;

  if (month) {
    const year = new Date().getFullYear();
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);
    query.date = { $gte: start, $lte: end };
  }

  if (category) {
    query.category = category;
  }

  if (!forceRefresh) {
    const cached = await Event.find(query)
      .sort({ date: 1 })
      .skip(skip)
      .limit(limit);

    if (cached.length > 0) return cached;
  }

  if (!destinationId) {
    return Event.find(query).sort({ date: 1 }).skip(skip).limit(limit).lean();
  }

  // Fallback: try fetching from external sources
  const destination = await Destination.findById(destinationId);
  if (!destination) return [];

  const events = await fetchExternalEvents(destination, { month, category });

  // Upsert into cache
  const expiresAt = new Date(Date.now() + CACHE_TTL_DAYS * 24 * 60 * 60 * 1000);
  for (const evt of events) {
    await Event.findOneAndUpdate(
      { source: evt.source, sourceId: evt.sourceId },
      {
        $set: {
          ...evt,
          destination: destinationId,
          cachedAt: new Date(),
          expiresAt,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // Re-query from cache with filters
  return Event.find(query).sort({ date: 1 }).skip(skip).limit(limit).lean();
};

/**
 * Fetch events from external sources.
 * This is a pluggable architecture — add source adapters as needed.
 */
const fetchExternalEvents = async (destination, options = {}) => {
  const results = [];

  // Source 1: Google Events (if API available in future)
  // Source 2: Custom scraper results
  // Source 3: Manual/admin entries (already in DB)

  // For now, return empty — admin manual entry (T20) is the primary source
  // as noted in plan.md risks: "VN festivals/spiritual events lack good APIs"
  return results;
};

/**
 * Get a single event by ID.
 */
const getEventById = async (eventId) => {
  return Event.findById(eventId).populate('destination', 'name slug');
};

/**
 * Get events for a destination within a date range.
 */
const getEventsByDateRange = async (destinationId, startDate, endDate) => {
  return Event.find({
    destination: destinationId,
    date: { $gte: startDate, $lte: endDate },
  }).sort({ date: 1 });
};

/**
 * Get distinct categories for a destination.
 */
const getCategories = async (destinationId) => {
  return Event.distinct('category', { destination: destinationId, category: { $ne: null } });
};

module.exports = {
  searchEvents,
  getEventById,
  getEventsByDateRange,
  getCategories,
};
