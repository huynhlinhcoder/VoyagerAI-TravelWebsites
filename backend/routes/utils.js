const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getEmergencyInfo } = require('../services/emergencyInfoService');
const { generatePackingList } = require('../services/packingListService');
const { getForecast } = require('../services/weatherService');
const { assertTripAccess, sendTripAccessError } = require('../utils/tripAccess');

// GET /api/sos?tripId=&lat=&lng=
router.get('/sos', auth, async (req, res) => {
  try {
    const { tripId, lat, lng, countryCode } = req.query;
    let destId = null;
    let cc = countryCode || 'VN';

    if (tripId) {
      const trip = await assertTripAccess(tripId, req.user);
      await trip.populate('destination', 'country');
      if (trip.destination?.country) {
        // Map country name to code (simplified)
        cc = trip.destination.country === 'Vietnam' ? 'VN' : cc;
        destId = trip.destination._id;
      }
    }

    const info = await getEmergencyInfo(cc, {
      lat: lat ? Number(lat) : undefined,
      lng: lng ? Number(lng) : undefined,
      destinationId: destId,
    });

    res.json(info);
  } catch (error) {
    sendTripAccessError(res, error);
  }
});

// GET /api/packing-list?tripId= or ?numDays=&tripType=&climate=
router.get('/packing-list', auth, async (req, res) => {
  try {
    const { tripId, numDays, tripType, climate } = req.query;
    let options = { numDays: Number(numDays) || 3, tripType, climate };

    if (tripId) {
      const trip = await assertTripAccess(tripId, req.user);
      if (trip) {
        options.numDays = trip.numDays;
        options.tripType = trip.preferences?.tripType || 'general';
      }
    }

    const list = generatePackingList(options);
    res.json({ packingList: list });
  } catch (error) {
    sendTripAccessError(res, error);
  }
});

// GET /api/weather?tripId= or ?lat=&lng=&numDays=
router.get('/weather', auth, async (req, res) => {
  try {
    const { tripId, lat, lng, numDays } = req.query;
    let coords = { lat: Number(lat), lng: Number(lng) };
    let days = Number(numDays) || 7;

    if (tripId) {
      const trip = await assertTripAccess(tripId, req.user);
      await trip.populate([
        { path: 'destination' },
        { path: 'itinerary.stops.place', select: 'location' },
      ]);
      if (trip?.destination?.center?.coordinates) {
        coords.lng = trip.destination.center.coordinates[0];
        coords.lat = trip.destination.center.coordinates[1];
        days = trip.numDays;
      }
      if (!Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
        const place = trip?.itinerary
          ?.flatMap((day) => day.stops || [])
          .map((stop) => stop.place?.location?.coordinates)
          .find((coordinates) => Array.isArray(coordinates) && coordinates.length === 2);
        if (place) {
          coords.lng = Number(place[0]);
          coords.lat = Number(place[1]);
          days = trip.numDays;
        }
      }
    }

    if (!Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
      return res.json({
        forecast: [],
        message: 'Chưa có tọa độ cho điểm đến của hành trình.',
      });
    }

    const forecast = await getForecast(coords.lat, coords.lng, { numDays: days });
    res.json({ forecast });
  } catch (error) {
    sendTripAccessError(res, error);
  }
});

module.exports = router;
