const mongoose = require('mongoose');
const GuideTour = require('../models/GuideTour');
const TourRegistration = require('../models/TourRegistration');
const { createTourPayment } = require('../services/paymentService');

/**
 * Server-side cancellation policy (T53 / OQ11 default).
 * Full refund if cancelled at least FULL_REFUND_DAYS before scheduledDate.
 * Cancellations by the tour's guide are always refund-eligible.
 */
const FULL_REFUND_DAYS = Number(process.env.TOUR_FULL_REFUND_DAYS) || 7;

const daysUntil = (date) => {
  const now = new Date();
  const target = new Date(date);
  return Math.ceil((target - now) / (24 * 60 * 60 * 1000));
};

/**
 * POST /api/tour-registrations  (T53)
 * User picks scheduledDate + numSeats. Seats are reserved atomically, then
 * payment is created via platform escrow (never direct guide↔user).
 */
const registerForTour = async (req, res) => {
  try {
    const { tourId, scheduledDateId, numSeats = 1, gateway = 'vnpay' } = req.body;

    if (!tourId || !scheduledDateId) {
      return res.status(400).json({
        message: 'tourId and scheduledDateId are required',
      });
    }

    const seats = Number(numSeats);
    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({ message: 'numSeats must be a positive integer' });
    }

    const tour = await GuideTour.findById(tourId);
    if (!tour || tour.status !== 'published') {
      return res.status(404).json({ message: 'Published tour not found' });
    }

    if (tour.guide.toString() === req.user.userId) {
      return res.status(400).json({ message: 'Guides cannot register for their own tours' });
    }

    const scheduled = tour.scheduledDates.id(scheduledDateId);
    if (!scheduled) {
      return res.status(400).json({ message: 'Invalid scheduledDateId' });
    }

    if (new Date(scheduled.date) < new Date()) {
      return res.status(400).json({ message: 'Cannot register for a past date' });
    }

    // Atomic capacity reservation — capacity check is IN the query filter
    // (never read-then-write) to prevent overbooking races (T53 risk).
    const updated = await GuideTour.findOneAndUpdate(
      {
        _id: tourId,
        status: 'published',
        scheduledDates: {
          $elemMatch: {
            _id: new mongoose.Types.ObjectId(scheduledDateId),
            seatsBooked: { $lte: tour.maxParticipants - seats },
          },
        },
      },
      { $inc: { 'scheduledDates.$.seatsBooked': seats } },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        message: 'Not enough remaining seats for this date',
      });
    }

    const pricePerPersonVnd = tour.pricePerPersonVnd;
    const totalCostVnd = pricePerPersonVnd * seats;

    let registration;
    try {
      registration = await TourRegistration.create({
        tour: tour._id,
        guide: tour.guide,
        user: req.user.userId,
        scheduledDateId: scheduled._id,
        scheduledDate: scheduled.date,
        numSeats: seats,
        pricePerPersonVnd,
        totalCostVnd,
        status: 'pending_payment',
      });
    } catch (createErr) {
      await GuideTour.updateOne(
        { _id: tourId, 'scheduledDates._id': scheduledDateId },
        { $inc: { 'scheduledDates.$.seatsBooked': -seats } }
      );
      throw createErr;
    }

    let payment;
    try {
      payment = await createTourPayment({
        userId: req.user.userId,
        registrationId: registration._id,
        amount: totalCostVnd,
        gateway,
      });
      registration.transaction = payment.transaction._id;
      await registration.save();
    } catch (payErr) {
      await GuideTour.updateOne(
        { _id: tourId, 'scheduledDates._id': scheduledDateId },
        { $inc: { 'scheduledDates.$.seatsBooked': -seats } }
      );
      registration.status = 'cancelled';
      registration.cancelledAt = new Date();
      registration.cancelReason = `Payment init failed: ${payErr.message}`;
      await registration.save();
      return res.status(502).json({
        message: 'Could not initiate payment',
      });
    }

    res.status(201).json({
      registration,
      transaction: payment.transaction,
      redirectUrl: payment.redirectUrl,
      message: 'Seats reserved. Complete payment to confirm.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/tour-registrations/my
 */
const listMyRegistrations = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { user: req.user.userId };
    if (status) query.status = status;

    const registrations = await TourRegistration.find(query)
      .populate('tour', 'title coverPhotoUrl destinationSlug durationDays')
      .populate('guide', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await TourRegistration.countDocuments(query);
    res.json({ registrations, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/tour-registrations/:id
 */
const getRegistration = async (req, res) => {
  try {
    const registration = await TourRegistration.findById(req.params.id)
      .populate(
        'tour',
        'title coverPhotoUrl destinationSlug durationDays itineraryOutline'
      )
      .populate('guide', 'name avatarUrl')
      .populate('user', 'name email');

    if (!registration) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    const uid = req.user.userId;
    const isParty =
      registration.user._id.toString() === uid || registration.guide._id.toString() === uid;
    if (!isParty) return res.status(403).json({ message: 'Access denied' });

    res.json({ registration });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/tour-registrations/:id/cancel  (T53)
 * Server-side cancellation policy — not just UI-hidden.
 * Releases seats; marks refundEligible based on FULL_REFUND_DAYS.
 */
const cancelRegistration = async (req, res) => {
  try {
    const { reason } = req.body;
    const registration = await TourRegistration.findById(req.params.id);
    if (!registration) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    const uid = req.user.userId;
    const isUser = registration.user.toString() === uid;
    const isGuide = registration.guide.toString() === uid;
    if (!isUser && !isGuide) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const previousStatus = registration.status;
    if (!['pending_payment', 'confirmed'].includes(previousStatus)) {
      return res.status(400).json({
        message: `Cannot cancel a ${previousStatus} registration`,
      });
    }

    const daysLeft = daysUntil(registration.scheduledDate);
    let refundEligible = false;
    if (previousStatus === 'confirmed') {
      refundEligible = isGuide || daysLeft >= FULL_REFUND_DAYS;
    }

    const nextStatus = previousStatus === 'confirmed' && refundEligible ? 'refunded' : 'cancelled';
    const cancelReason = reason
      ? String(reason).trim()
      : isGuide
      ? 'Cancelled by guide'
      : 'Cancelled by user';
    const cancelled = await TourRegistration.findOneAndUpdate(
      { _id: registration._id, status: previousStatus },
      {
        $set: {
          status: nextStatus,
          cancelledAt: new Date(),
          cancelReason,
          refundEligible,
        },
      },
      { new: true }
    );
    if (!cancelled) {
      return res.status(409).json({ message: 'Registration was already updated' });
    }

    await GuideTour.updateOne(
      {
        _id: registration.tour,
        'scheduledDates._id': registration.scheduledDateId,
      },
      { $inc: { 'scheduledDates.$.seatsBooked': -registration.numSeats } }
    );

    if (registration.transaction) {
      const Transaction = require('../models/Transaction');
      const transactionUpdate = refundEligible
        ? {
            status: 'refunded',
            metadata: { refundReason: cancelReason, refundedAt: new Date().toISOString() },
          }
        : { status: 'failed', metadata: { cancelReason } };
      await Transaction.findOneAndUpdate(
        { _id: registration.transaction, status: { $in: ['pending', 'completed'] } },
        transactionUpdate
      );
    }

    res.json({
      registration: cancelled,
      refundEligible,
      policy: {
        fullRefundDays: FULL_REFUND_DAYS,
        daysUntilTour: daysLeft,
      },
      message: refundEligible
        ? 'Registration cancelled with refund'
        : 'Registration cancelled (no refund under cancellation policy)',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  registerForTour,
  listMyRegistrations,
  getRegistration,
  cancelRegistration,
};
