const GuideBooking = require('../models/GuideBooking');
const GuideProfile = require('../models/GuideProfile');
const Trip = require('../models/Trip');
const { sendNotification } = require('../services/notificationService');
const { recomputeGuideStats } = require('./guideController');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const calcNumDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = Math.ceil((end - start) / MS_PER_DAY) + 1;
  return Math.max(1, diff);
};

/**
 * Fold accepted private-guide cost into Trip.estimatedCost (T47).
 * Uses the same budget path as itinerary costs — never an untracked line item.
 * On decline/cancel of a previously-accepted booking, the cost is removed.
 */
const adjustTripForGuideCost = async (tripId, costDelta, warningMsg) => {
  const trip = await Trip.findById(tripId);
  if (!trip) return null;

  trip.estimatedCost = Math.max(0, (trip.estimatedCost || 0) + costDelta);

  if (warningMsg) {
    const warnings = Array.isArray(trip.warnings) ? [...trip.warnings] : [];
    if (!warnings.includes(warningMsg)) warnings.push(warningMsg);
    // Flag over-budget after guide cost is added.
    if (trip.estimatedCost > trip.budget) {
      const overMsg = `Guide booking pushes estimated cost (${trip.estimatedCost}) over budget (${trip.budget})`;
      if (!warnings.includes(overMsg)) warnings.push(overMsg);
    }
    trip.warnings = warnings;
  }

  await trip.save();
  return trip;
};

/**
 * POST /api/guide-bookings  (T47)
 * Trip owner requests a guide for their already-created AI trip.
 */
const createBooking = async (req, res) => {
  try {
    const { tripId, guideId, startDate, endDate, message } = req.body;

    if (!tripId || !guideId || !startDate || !endDate) {
      return res.status(400).json({
        message: 'tripId, guideId, startDate, and endDate are required',
      });
    }

    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Only the trip owner can book a guide' });
    }

    const profile = await GuideProfile.findOne({
      $or: [{ user: guideId }, { _id: guideId }],
      status: 'approved',
    });
    if (!profile) {
      return res.status(404).json({ message: 'Approved guide not found' });
    }

    const guideUserId = profile.user.toString();
    if (guideUserId === req.user.userId) {
      return res.status(400).json({ message: 'Cannot book yourself as a guide' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return res.status(400).json({ message: 'Invalid date range' });
    }

    // Block duplicate pending/accepted bookings for same trip+guide.
    const existing = await GuideBooking.findOne({
      trip: tripId,
      guide: guideUserId,
      status: { $in: ['pending', 'accepted'] },
    });
    if (existing) {
      return res.status(409).json({
        message: 'You already have an active booking with this guide for this trip',
        booking: existing,
      });
    }

    const numDays = calcNumDays(start, end);
    const pricePerDayVnd = profile.pricePerDayVnd || 0;
    const totalCostVnd = pricePerDayVnd * numDays;

    const booking = await GuideBooking.create({
      trip: tripId,
      user: req.user.userId,
      guide: guideUserId,
      guideProfile: profile._id,
      startDate: start,
      endDate: end,
      numDays,
      pricePerDayVnd,
      totalCostVnd,
      message: message ? String(message).trim() : '',
      status: 'pending',
    });

    const populated = await GuideBooking.findById(booking._id)
      .populate('guide', 'name avatarUrl')
      .populate('guideProfile', 'bio languages pricePerDayVnd stats')
      .populate('trip', 'title budget estimatedCost');

    await sendNotification({
      userId: guideUserId,
      type: 'booking',
      subject: 'Yêu cầu đặt hướng dẫn viên mới',
      body: `${trip.title || 'Chuyến đi'} vừa nhận một yêu cầu đặt hướng dẫn viên từ ${req.user.userId ? 'người dùng của bạn' : 'khách hàng'}. Vui lòng phản hồi trong dashboard của bạn.`,
      channel: 'both',
      link: '/guide/dashboard',
      metadata: { category: 'guide_booking_new', bookingId: booking._id.toString(), tripId: tripId },
    });

    res.status(201).json({ booking: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guide-bookings/my  — user's outgoing private bookings
 */
const listMyBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { user: req.user.userId };
    if (status) query.status = status;

    const bookings = await GuideBooking.find(query)
      .populate('guide', 'name avatarUrl')
      .populate('guideProfile', 'bio languages pricePerDayVnd stats')
      .populate('trip', 'title numDays startDate')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await GuideBooking.countDocuments(query);
    res.json({ bookings, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guide-bookings/incoming  — guide's incoming requests (T48)
 */
const listIncomingBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { guide: req.user.userId };
    if (status) query.status = status;

    const bookings = await GuideBooking.find(query)
      .populate('user', 'name avatarUrl')
      .populate({
        path: 'trip',
        select: 'title numDays startDate budget estimatedCost destination',
        populate: { path: 'destination', select: 'name slug' },
      })
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await GuideBooking.countDocuments(query);
    res.json({ bookings, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guide-bookings/:id
 */
const getBooking = async (req, res) => {
  try {
    const booking = await GuideBooking.findById(req.params.id)
      .populate('user', 'name avatarUrl')
      .populate('guide', 'name avatarUrl')
      .populate('guideProfile')
      .populate({
        path: 'trip',
        select: 'title numDays startDate budget estimatedCost destination itinerary',
        populate: { path: 'destination', select: 'name slug' },
      });

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const uid = req.user.userId;
    const isParty =
      booking.user._id.toString() === uid || booking.guide._id.toString() === uid;
    if (!isParty) return res.status(403).json({ message: 'Access denied' });

    res.json({ booking });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/guide-bookings/:id/respond  (T47)
 * Guide accepts or declines. On accept, cost is folded into Trip.estimatedCost.
 */
const respondToBooking = async (req, res) => {
  try {
    const { action, declineReason } = req.body;
    if (!['accept', 'decline'].includes(action)) {
      return res.status(400).json({ message: 'action must be accept or decline' });
    }

    const booking = await GuideBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.guide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Only the assigned guide can respond' });
    }
    if (booking.status !== 'pending') {
      return res.status(400).json({ message: `Booking is already ${booking.status}` });
    }

    booking.respondedAt = new Date();

    if (action === 'accept') {
      booking.status = 'accepted';
      await booking.save();

      await adjustTripForGuideCost(
        booking.trip,
        booking.totalCostVnd,
        `Private guide booking accepted (+${booking.totalCostVnd} VND)`
      );
    } else {
      booking.status = 'declined';
      booking.declineReason = declineReason ? String(declineReason).trim() : '';
      await booking.save();
    }

    // Stats are always recomputed from source data (single source of truth).
    await recomputeGuideStats(booking.guide);

    const populated = await GuideBooking.findById(booking._id)
      .populate('user', 'name avatarUrl')
      .populate('trip', 'title budget estimatedCost warnings');

    const recipientId = booking.user;
    const subject = action === 'accept'
      ? 'Yêu cầu đặt hướng dẫn viên đã được chấp nhận'
      : 'Yêu cầu đặt hướng dẫn viên đã bị từ chối';
    const body = action === 'accept'
      ? `Hướng dẫn viên đã chấp nhận yêu cầu cho chuyến đi ${populated.trip?.title || 'của bạn'}. Chi phí đã được cập nhật vào ngân sách chuyến đi.`
      : `Hướng dẫn viên đã từ chối yêu cầu cho chuyến đi ${populated.trip?.title || 'của bạn'}. ${declineReason ? `Lý do: ${declineReason}.` : ''}`;

    await sendNotification({
      userId: recipientId,
      type: 'booking',
      subject,
      body,
      channel: 'both',
      link: '/trips/mine',
      metadata: { category: 'guide_booking_response', bookingId: booking._id.toString(), action },
    });

    res.json({ booking: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/guide-bookings/:id/cancel
 * Either booking party (trip owner or assigned guide) can cancel a pending/accepted booking.
 * If previously accepted, remove guide cost from trip estimatedCost.
 */
const cancelBooking = async (req, res) => {
  try {
    const booking = await GuideBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const uid = req.user.userId;
    const isParty = booking.user.toString() === uid || booking.guide.toString() === uid;
    if (!isParty) return res.status(403).json({ message: 'Access denied' });

    if (!['pending', 'accepted'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot cancel a ${booking.status} booking` });
    }

    const wasAccepted = booking.status === 'accepted';
    booking.status = 'cancelled';
    booking.respondedAt = booking.respondedAt || new Date();
    await booking.save();

    if (wasAccepted) {
      await adjustTripForGuideCost(
        booking.trip,
        -booking.totalCostVnd,
        `Private guide booking cancelled (−${booking.totalCostVnd} VND)`
      );
    }

    const cancelledByTraveller = booking.user.toString() === uid;
    const counterpartId = cancelledByTraveller ? booking.guide : booking.user;
    await sendNotification({
      userId: counterpartId,
      type: 'booking',
      subject: 'Booking hướng dẫn viên đã bị hủy',
      body: `Một booking hướng dẫn viên đã được hủy. Chuyến đi liên quan đã được cập nhật trạng thái tương ứng.`,
      channel: 'both',
      link: cancelledByTraveller ? '/guide/bookings' : '/trips/mine',
      metadata: { category: 'guide_booking_cancelled', bookingId: booking._id.toString() },
    });

    res.json({ booking, message: 'Booking cancelled' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/guide-bookings/:id/complete
 * The assigned guide marks an accepted booking as completed.
 */
const completeBooking = async (req, res) => {
  try {
    const booking = await GuideBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.guide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Only the assigned guide can complete a booking' });
    }
    if (booking.status !== 'accepted') {
      return res.status(400).json({ message: 'Only accepted bookings can be completed' });
    }

    booking.status = 'completed';
    await booking.save();

    await recomputeGuideStats(booking.guide);

    res.json({ booking, message: 'Booking marked completed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createBooking,
  listMyBookings,
  listIncomingBookings,
  getBooking,
  respondToBooking,
  cancelBooking,
  completeBooking,
};
