const Place = require('../models/Place');
const Destination = require('../models/Destination');
const { searchPlaces } = require('../services/googlePlacesService');

const DEFAULT_QUERIES = ['tourist attractions', 'restaurants', 'hotels', 'cafes'];
const CACHE_TTL_DAYS = 7;

/**
 * Refresh the Places cache for all destinations.
 * Intended to be called by a cron job or manual trigger.
 */
const refreshPlacesCache = async () => {
  const destinations = await Destination.find({});
  let refreshed = 0;
  let errors = 0;

  for (const dest of destinations) {
    const lat = dest.center?.coordinates?.[1];
    const lng = dest.center?.coordinates?.[0];

    for (const query of DEFAULT_QUERIES) {
      try {
        await searchPlaces(`${query} in ${dest.name}`, dest._id, {
          lat,
          lng,
          forceRefresh: true,
          maxResults: 20,
        });
        refreshed++;
      } catch (error) {
        console.error(
          `[refreshPlacesCache] Failed for "${query}" in ${dest.name}: ${error.message}`
        );
        errors++;
      }
    }
  }

  // Clean up expired entries
  const deleted = await Place.deleteMany({ expiresAt: { $lt: new Date() } });

  return {
    destinations: destinations.length,
    queriesRefreshed: refreshed,
    errors,
    expiredDeleted: deleted.deletedCount,
  };
};

module.exports = { refreshPlacesCache };
