const Place = require('../models/Place');

const GOOGLE_BASE = 'https://places.googleapis.com/v1';
const CACHE_TTL_DAYS = 7;

/**
 * Search places by text query near a destination.
 * Checks Mongo cache first; falls back to Google Places API (new).
 */
const searchPlaces = async (query, destinationId, options = {}) => {
  const { lat, lng, radiusMeters = 10000, maxResults = 10, forceRefresh = false } = options;

  // Check cache first
  if (!forceRefresh) {
    const cached = await Place.find({
      destination: destinationId,
      name: { $regex: query, $options: 'i' },
      expiresAt: { $gt: new Date() },
    }).limit(maxResults);

    if (cached.length > 0) return cached;
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    throw new Error('GOOGLE_PLACES_API_KEY is not configured');
  }

  const body = {
    textQuery: query,
    maxResultCount: maxResults,
  };
  if (lat != null && lng != null) {
    body.locationBias = {
      circle: { center: { latitude: lat, longitude: lng }, radius: radiusMeters },
    };
  }

  const fieldMask = [
    'places.id',
    'places.displayName',
    'places.formattedAddress',
    'places.location',
    'places.types',
    'places.priceLevel',
    'places.rating',
    'places.userRatingCount',
    'places.regularOpeningHours',
    'places.photos',
  ].join(',');

  let data;
  try {
    const res = await fetch(`${GOOGLE_BASE}/places:searchText`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': fieldMask,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Google Places API error ${res.status}: ${errBody}`);
    }
    data = await res.json();
  } catch (error) {
    if (error.message.includes('Google Places API error')) throw error;
    throw new Error(`Google Places request failed: ${error.message}`);
  }

  if (!data.places || data.places.length === 0) return [];

  // Upsert into cache
  const expiresAt = new Date(Date.now() + CACHE_TTL_DAYS * 24 * 60 * 60 * 1000);
  const results = [];

  for (const p of data.places) {
    const priceLevelMap = {
      PRICE_LEVEL_FREE: 0,
      PRICE_LEVEL_INEXPENSIVE: 1,
      PRICE_LEVEL_MODERATE: 2,
      PRICE_LEVEL_EXPENSIVE: 3,
      PRICE_LEVEL_VERY_EXPENSIVE: 4,
    };

    const doc = await Place.findOneAndUpdate(
      { googlePlaceId: p.id },
      {
        $set: {
          name: p.displayName?.text || '',
          destination: destinationId,
          googlePlaceId: p.id,
          types: p.types || [],
          address: p.formattedAddress || '',
          location: {
            type: 'Point',
            coordinates: [p.location?.longitude || 0, p.location?.latitude || 0],
          },
          priceLevel: priceLevelMap[p.priceLevel] ?? null,
          rating: p.rating ?? null,
          userRatingsTotal: p.userRatingCount || 0,
          openingHours: p.regularOpeningHours || null,
          photos: (p.photos || []).slice(0, 5).map((ph) => ph.name),
          cachedAt: new Date(),
          expiresAt,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    results.push(doc);
  }

  return results;
};

/**
 * Get nearby places by coordinates.
 */
const getNearbyPlaces = async (lat, lng, destinationId, options = {}) => {
  const { radiusMeters = 5000, types = [], maxResults = 10 } = options;

  // Check cache
  const cacheQuery = {
    destination: destinationId,
    expiresAt: { $gt: new Date() },
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: radiusMeters,
      },
    },
  };
  const cached = await Place.find(cacheQuery).limit(maxResults);
  if (cached.length > 0) return cached;

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_PLACES_API_KEY is not configured');

  const body = {
    locationRestriction: {
      circle: { center: { latitude: lat, longitude: lng }, radius: radiusMeters },
    },
    maxResultCount: maxResults,
  };
  if (types.length > 0) {
    body.includedTypes = types;
  }

  const fieldMask = [
    'places.id',
    'places.displayName',
    'places.formattedAddress',
    'places.location',
    'places.types',
    'places.priceLevel',
    'places.rating',
    'places.userRatingCount',
  ].join(',');

  const res = await fetch(`${GOOGLE_BASE}/places:searchNearby`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': fieldMask,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Google Places Nearby error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  if (!data.places || data.places.length === 0) return [];

  const expiresAt = new Date(Date.now() + CACHE_TTL_DAYS * 24 * 60 * 60 * 1000);
  const results = [];

  for (const p of data.places) {
    const doc = await Place.findOneAndUpdate(
      { googlePlaceId: p.id },
      {
        $set: {
          name: p.displayName?.text || '',
          destination: destinationId,
          googlePlaceId: p.id,
          types: p.types || [],
          address: p.formattedAddress || '',
          location: {
            type: 'Point',
            coordinates: [p.location?.longitude || 0, p.location?.latitude || 0],
          },
          rating: p.rating ?? null,
          userRatingsTotal: p.userRatingCount || 0,
          cachedAt: new Date(),
          expiresAt,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    results.push(doc);
  }

  return results;
};

/**
 * Get a single place's details by its Mongo _id.
 */
const getPlaceById = async (placeId) => {
  return Place.findById(placeId);
};

/**
 * Get all cached places for a destination.
 */
const getPlacesByDestination = async (destinationId, options = {}) => {
  const { limit = 100, skip = 0 } = options;
  return Place.find({ destination: destinationId })
    .sort({ rating: -1 })
    .skip(skip)
    .limit(limit);
};

module.exports = {
  searchPlaces,
  getNearbyPlaces,
  getPlaceById,
  getPlacesByDestination,
};
