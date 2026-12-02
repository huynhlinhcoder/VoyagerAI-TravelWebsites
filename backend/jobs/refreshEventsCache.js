const Event = require('../models/Event');
const Destination = require('../models/Destination');
const { searchEvents } = require('../services/eventService');

const CACHE_TTL_DAYS = 14;

/**
 * Refresh the Events cache for all destinations.
 * Intended to be called by a cron job or manual trigger.
 */
const refreshEventsCache = async () => {
  const destinations = await Destination.find({});
  let refreshed = 0;
  let errors = 0;

  const currentMonth = new Date().getMonth() + 1;
  // Refresh current month + next 2 months
  const months = [currentMonth, currentMonth + 1, currentMonth + 2].map(
    (m) => ((m - 1) % 12) + 1
  );

  for (const dest of destinations) {
    for (const month of months) {
      try {
        await searchEvents(dest._id, { month, forceRefresh: true });
        refreshed++;
      } catch (error) {
        console.error(
          `[refreshEventsCache] Failed for ${dest.name} month ${month}: ${error.message}`
        );
        errors++;
      }
    }
  }

  // Clean up expired entries
  const deleted = await Event.deleteMany({ expiresAt: { $lt: new Date() } });

  return {
    destinations: destinations.length,
    monthsRefreshed: refreshed,
    errors,
    expiredDeleted: deleted.deletedCount,
  };
};

module.exports = { refreshEventsCache };
