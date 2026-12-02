const mongoose = require('mongoose');
const Trip = require('../models/Trip');
const TripMember = require('../models/TripMember');

/**
 * Trip access policy — single source of truth for every trip-scoped endpoint.
 *
 *   owner            full control: edit, delete, invite, replan, book a guide
 *   accepted member  read the trip and use its tools (expenses, weather, SOS,
 *                    packing list, AI chat)
 *   admin            no implicit access. Trips are private user data; admins
 *                    work only through /api/admin.
 *
 * Returns the (unpopulated) trip document or throws an Error with .status.
 */
const assertTripAccess = async (tripId, user, { requireOwner = false } = {}) => {
  if (!tripId || !mongoose.Types.ObjectId.isValid(tripId)) {
    const err = new Error('Invalid trip id');
    err.status = 400;
    throw err;
  }

  const trip = await Trip.findById(tripId);
  if (!trip) {
    const err = new Error('Trip not found');
    err.status = 404;
    throw err;
  }

  const userId = user?.userId?.toString?.() || String(user?.userId || '');
  if (trip.user.toString() === userId) return trip;

  const membership = requireOwner
    ? null
    : await TripMember.findOne({ trip: trip._id, user: userId, status: 'accepted' }).select('_id');

  if (!membership) {
    const err = new Error(requireOwner ? 'Only the trip owner can do this' : 'Access denied');
    err.status = 403;
    err.code = 'trip.idor';
    throw err;
  }

  return trip;
};

/** Map an assertTripAccess error (or any other) onto an HTTP response. */
const sendTripAccessError = (res, err) =>
  err && err.status
    ? res.status(err.status).json({ message: err.message })
    : res.status(500).json({ message: 'Server error' });

module.exports = { assertTripAccess, sendTripAccessError };
