const Trip = require('../models/Trip');
const Destination = require('../models/Destination');
const { assertTripAccess, sendTripAccessError } = require('../utils/tripAccess');
const { sendNotification } = require('../services/notificationService');
const { generateItinerary, replanFromStop, generateMultipleOptions } = require('../services/aiItineraryService');
const { reconcileBudget, validateBudget } = require('../services/budgetReconciler');
const { exportGPX, exportKML } = require('../services/offlineMapExportService');

// POST /api/trips
const createTrip = async (req, res) => {
  try {
    const { destinationId, budget, numDays, currency, startDate, preferences, title } = req.body;

    if (!destinationId || !budget || !numDays) {
      return res.status(400).json({ message: 'destinationId, budget, and numDays are required' });
    }

    const budgetCheck = validateBudget(budget, numDays);
    if (!budgetCheck.valid) {
      return res.status(400).json({ message: budgetCheck.message });
    }

    const destination = await Destination.findById(destinationId);
    if (!destination) {
      return res.status(404).json({ message: 'Destination not found' });
    }

    // Create trip in draft
    const trip = await Trip.create({
      user: req.user.userId,
      destination: destinationId,
      title: title || `Trip to ${destination.name}`,
      budget,
      currency: currency || 'VND',
      numDays,
      startDate: startDate || null,
      preferences: preferences || {},
      status: 'generating',
    });

    // Generate itinerary async (don't block response too long)
    try {
      const aiResult = await generateItinerary({
        destination: destination.name,
        destinationId,
        budget,
        numDays,
        currency: currency || 'VND',
        preferences,
      });

      const reconciled = await reconcileBudget({
        destination: destination.name,
        destinationId,
        budget,
        numDays,
        currency: currency || 'VND',
        preferences,
        aiResult,
      });

      trip.itinerary = reconciled.itinerary.itinerary.map((day) => ({
        day: day.day,
        date: startDate
          ? new Date(new Date(startDate).getTime() + (day.day - 1) * 86400000)
          : undefined,
        stops: day.stops.map((s) => ({
          place: s.placeId || undefined,
          name: s.name,
          startTime: s.startTime,
          endTime: s.endTime,
          estimatedCost: s.estimatedCost,
          travelCostFromPrev: s.travelCostFromPrev || 0,
          travelMode: s.travelMode || 'driving',
          notes: s.notes || '',
        })),
        dayCost: day.dayCost || 0,
      }));
      trip.estimatedCost = reconciled.estimatedCost;
      trip.status = 'planned';
      trip.warnings = reconciled.warnings || [];

      await trip.save();
    } catch (error) {
      trip.status = 'draft';
      trip.warnings = [`Generation failed: ${error.message}`];
      await trip.save();
    }

    const populated = await Trip.findById(trip._id)
      .populate('destination', 'name slug')
      .lean();

    await sendNotification({
      userId: req.user.userId,
      type: 'system',
      subject: trip.status === 'planned' ? 'Chuyến đi đã sẵn sàng' : 'Chuyến đi đang được xử lý',
      body: trip.status === 'planned'
        ? `Chuyến đi "${trip.title}" đã được tạo và lên lịch thành công. Bạn có thể xem lộ trình chi tiết ngay bây giờ.`
        : `Chuyến đi "${trip.title}" đang được xử lý. Hệ thống sẽ cập nhật lộ trình sớm nhất có thể.`,
      channel: 'both',
      link: '/trips/my',
      metadata: { category: 'trip_created', tripId: String(trip._id) },
    });

    res.status(201).json({ trip: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/trips
const getMyTrips = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { user: req.user.userId };
    if (status) query.status = status;

    const trips = await Trip.find(query)
      .populate('destination', 'name slug')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const total = await Trip.countDocuments(query);

    res.json({ trips, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/trips/:id
const getTripById = async (req, res) => {
  try {
    // Owner or accepted member (read-only for members).
    const trip = await assertTripAccess(req.params.id, req.user);
    await trip.populate([
      { path: 'destination', select: 'name slug country' },
      { path: 'itinerary.stops.place', select: 'name location address rating' },
    ]);

    // Tell the client what this caller may do (members are read-only).
    const access = trip.user.toString() === req.user.userId ? 'owner' : 'member';
    res.json({ trip, access });
  } catch (error) {
    sendTripAccessError(res, error);
  }
};

// DELETE /api/trips/:id
const deleteTrip = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (trip.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await trip.deleteOne();
    res.json({ message: 'Trip deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/trips/:id
const updateTrip = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    if (trip.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Whitelist updatable fields
    const allowed = ['title', 'status', 'preferences', 'startDate', 'itinerary'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) trip[key] = req.body[key];
    }

    await trip.save();
    res.json({ trip });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/trips/:id/favorite
const toggleFavorite = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    if (trip.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    trip.isFavorite = !trip.isFavorite;
    await trip.save();
    res.json({ trip });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/trips/public
const getPublicTrips = async (req, res) => {
  try {
    const { page = 1, limit = 10, destination } = req.query;
    const query = { isPublic: true, status: 'planned' };
    if (destination) query.destination = destination;

    const trips = await Trip.find(query)
      .populate('destination', 'name slug')
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const total = await Trip.countDocuments(query);
    res.json({ trips, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/trips/:id/copy
const copyTrip = async (req, res) => {
  try {
    const source = await Trip.findById(req.params.id).lean();
    if (!source) return res.status(404).json({ message: 'Trip not found' });

    // Must be public or owned by user
    if (!source.isPublic && source.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const copy = await Trip.create({
      user: req.user.userId,
      destination: source.destination,
      title: `Copy of ${source.title}`,
      budget: source.budget,
      currency: source.currency,
      numDays: source.numDays,
      preferences: source.preferences,
      itinerary: source.itinerary,
      estimatedCost: source.estimatedCost,
      status: 'planned',
    });

    res.status(201).json({ trip: copy });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createTrip, getMyTrips, getTripById, updateTrip, deleteTrip,
  toggleFavorite, getPublicTrips, copyTrip, replan, compareOptions, exportTrip,
};

// POST /api/trips/:id/replan
async function replan(req, res) {
  try {
    const { fromDay, fromStopIndex, changedPreferences } = req.body;
    const trip = await Trip.findById(req.params.id).populate('destination', 'name');
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const result = await replanFromStop({
      trip,
      fromDay: fromDay || 1,
      fromStopIndex: fromStopIndex || 0,
      changedPreferences,
    });

    const reconciled = await reconcileBudget({
      destination: trip.destination.name,
      destinationId: trip.destination._id,
      budget: trip.budget,
      numDays: trip.numDays,
      currency: trip.currency,
      preferences: trip.preferences,
      aiResult: result,
    });

    trip.itinerary = reconciled.itinerary.itinerary.map((day) => ({
      day: day.day,
      stops: day.stops.map((s) => ({
        place: s.placeId || undefined,
        name: s.name,
        startTime: s.startTime,
        endTime: s.endTime,
        estimatedCost: s.estimatedCost,
        travelCostFromPrev: s.travelCostFromPrev || 0,
        travelMode: s.travelMode || 'driving',
        notes: s.notes || '',
      })),
      dayCost: day.dayCost || 0,
    }));
    trip.estimatedCost = reconciled.estimatedCost;
    trip.warnings = reconciled.warnings || [];
    await trip.save();

    res.json({ trip });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/trips/compare
async function compareOptions(req, res) {
  try {
    const { destinationId, budget, numDays, currency, preferences } = req.body;
    if (!destinationId || !budget || !numDays) {
      return res.status(400).json({ message: 'destinationId, budget, numDays required' });
    }

    const destination = await Destination.findById(destinationId);
    if (!destination) return res.status(404).json({ message: 'Destination not found' });

    const options = await generateMultipleOptions({
      destination: destination.name,
      destinationId,
      budget,
      numDays,
      currency: currency || 'VND',
      preferences,
    });

    res.json({ options });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/trips/:id/export?format=gpx|kml
async function exportTrip(req, res) {
  try {
    let trip;
    try {
      trip = await assertTripAccess(req.params.id, req.user);
    } catch (err) {
      return sendTripAccessError(res, err);
    }
    await trip.populate('itinerary.stops.place', 'name location');
    trip = trip.toObject();

    const format = req.query.format || 'gpx';
    let content, contentType, ext;

    if (format === 'kml') {
      content = exportKML(trip);
      contentType = 'application/vnd.google-earth.kml+xml';
      ext = 'kml';
    } else {
      content = exportGPX(trip);
      contentType = 'application/gpx+xml';
      ext = 'gpx';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="trip-${trip._id}.${ext}"`);
    res.send(content);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}
