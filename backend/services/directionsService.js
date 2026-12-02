const travelCostRates = require('../config/travelCostRates');

const GOOGLE_DIRECTIONS_BASE = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const GOOGLE_DISTANCE_MATRIX_BASE =
  'https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix';

/**
 * Get route between two coordinates.
 * Returns { distanceKm, durationMin, polyline, travelCost }.
 */
const getRoute = async (origin, destination, options = {}) => {
  const { mode = 'driving' } = options;

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_PLACES_API_KEY is not configured');

  const travelModeMap = {
    driving: 'DRIVE',
    transit: 'TRANSIT',
    walking: 'WALK',
    bicycling: 'BICYCLE',
    motorcycle: 'TWO_WHEELER',
  };

  const body = {
    origin: {
      location: {
        latLng: { latitude: origin.lat, longitude: origin.lng },
      },
    },
    destination: {
      location: {
        latLng: { latitude: destination.lat, longitude: destination.lng },
      },
    },
    travelMode: travelModeMap[mode] || 'DRIVE',
    routingPreference: mode === 'transit' ? undefined : 'TRAFFIC_AWARE',
  };

  const res = await fetch(GOOGLE_DIRECTIONS_BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration,routes.polyline',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Google Routes API error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  const route = data.routes?.[0];
  if (!route) return null;

  const distanceKm = (route.distanceMeters || 0) / 1000;
  const durationMin = Math.round(parseInt(route.duration || '0', 10) / 60);
  const travelCost = calculateTravelCost(distanceKm, mode);

  return {
    distanceKm: Math.round(distanceKm * 100) / 100,
    durationMin,
    polyline: route.polyline?.encodedPolyline || null,
    travelCost,
    mode,
  };
};

/**
 * Calculate travel cost from distance and mode using the rates table.
 */
const calculateTravelCost = (distanceKm, mode = 'driving') => {
  const rate = travelCostRates[mode] || travelCostRates.driving;
  return Math.round(distanceKm * rate.perKm);
};

/**
 * Get distance/duration between multiple origin-destination pairs.
 * origins and destinations are arrays of { lat, lng }.
 */
const getDistanceMatrix = async (origins, destinations, options = {}) => {
  const { mode = 'driving' } = options;

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_PLACES_API_KEY is not configured');

  const travelModeMap = {
    driving: 'DRIVE',
    transit: 'TRANSIT',
    walking: 'WALK',
    bicycling: 'BICYCLE',
    motorcycle: 'TWO_WHEELER',
  };

  const body = {
    origins: origins.map((o) => ({
      waypoint: { location: { latLng: { latitude: o.lat, longitude: o.lng } } },
    })),
    destinations: destinations.map((d) => ({
      waypoint: { location: { latLng: { latitude: d.lat, longitude: d.lng } } },
    })),
    travelMode: travelModeMap[mode] || 'DRIVE',
  };

  const res = await fetch(GOOGLE_DISTANCE_MATRIX_BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': '*',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Google Distance Matrix error ${res.status}: ${errBody}`);
  }

  const data = await res.json();

  return (data || []).map((element) => {
    const distanceKm = (element.distanceMeters || 0) / 1000;
    const durationMin = Math.round(parseInt(element.duration || '0', 10) / 60);
    return {
      originIndex: element.originIndex,
      destinationIndex: element.destinationIndex,
      distanceKm: Math.round(distanceKm * 100) / 100,
      durationMin,
      travelCost: calculateTravelCost(distanceKm, mode),
      status: element.condition || 'OK',
    };
  });
};

module.exports = { getRoute, calculateTravelCost, getDistanceMatrix };
