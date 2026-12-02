const mongoose = require('mongoose');
const Review = require('../models/Review');
const TourRegistration = require('../models/TourRegistration');
const GuideBooking = require('../models/GuideBooking');
const GuideTour = require('../models/GuideTour');
const GuideProfile = require('../models/GuideProfile');
const { sendNotification } = require('../services/notificationService');
const { recomputeGuideStats } = require('./guideController');

/**
 * Eligibility checks before creating a review.
 * - tour (T55): only users with a confirmed/completed TourRegistration for a
 *   past scheduled date of that tour may review.
 * - guide: only users with a completed (or accepted past-end) private booking.
 */
const assertCanReview = async ({ userId, targetType, targetId }) => {
  if (targetType === 'tour') {
    const registration = await TourRegistration.findOne({
      user: userId,
      tour: targetId,
      status: { $in: ['confirmed', 'completed'] },
    }).sort({ scheduledDate: -1 });

    if (!registration) {
      return {
        ok: false,
        status: 403,
        message: 'Only confirmed tour participants can review this tour',
      };
    }

    const dayEnd = new Date(registration.scheduledDate);
    dayEnd.setHours(23, 59, 59, 999);
    if (Date.now() < dayEnd.getTime()) {
      return {
        ok: false,
        status: 400,
        message: 'You can review the tour only after the scheduled date has passed',
      };
    }

    return { ok: true, registration };
  }

  if (targetType === 'guide') {
    // targetId may be GuideProfile _id or User _id.
    const profile = await GuideProfile.findOne({
      $or: [{ _id: targetId }, { user: targetId }],
    });
    if (!profile) {
      return { ok: false, status: 404, message: 'Guide not found' };
    }

    const booking = await GuideBooking.findOne({
      user: userId,
      guide: profile.user,
      status: { $in: ['completed', 'accepted'] },
    }).sort({ endDate: -1 });

    if (!booking) {
      return {
        ok: false,
        status: 403,
        message: 'Only users who booked this guide can leave a review',
      };
    }

    if (booking.status === 'accepted') {
      const end = new Date(booking.endDate);
      end.setHours(23, 59, 59, 999);
      if (Date.now() < end.getTime()) {
        return {
          ok: false,
          status: 400,
          message: 'You can review the guide only after the booking ends',
        };
      }
    }

    return { ok: true, booking, profile };
  }

  return { ok: true };
};

/**
 * After a guide/tour review, refresh aggregates on GuideProfile / GuideTour.
 */
const refreshRatingAggregates = async ({ targetType, targetId }) => {
  if (targetType === 'tour') {
    const stats = await Review.aggregate([
      {
        $match: {
          targetType: 'tour',
          targetId: new mongoose.Types.ObjectId(targetId),
        },
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]);

    const tour = await GuideTour.findByIdAndUpdate(
      targetId,
      {
        stats: {
          avgRating: stats[0]?.avgRating
            ? Math.round(stats[0].avgRating * 10) / 10
            : 0,
          reviewCount: stats[0]?.reviewCount || 0,
        },
      },
      { new: true }
    );

    if (tour) await recomputeGuideStats(tour.guide);
    return;
  }

  if (targetType === 'guide') {
    const profile = await GuideProfile.findOne({
      $or: [{ _id: targetId }, { user: targetId }],
    });
    if (profile) await recomputeGuideStats(profile.user);
  }
};

// POST /api/reviews
const createReview = async (req, res) => {
  try {
    const { targetType, targetId, rating, comment, photos } = req.body;
    if (!targetType || !targetId || rating == null) {
      return res.status(400).json({ message: 'targetType, targetId, rating required' });
    }

    if (!['place', 'event', 'guide', 'tour'].includes(targetType)) {
      return res.status(400).json({ message: 'Invalid targetType' });
    }

    const ratingNum = Number(rating);
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: 'rating must be between 1 and 5' });
    }

    const eligibility = await assertCanReview({
      userId: req.user.userId,
      targetType,
      targetId,
    });
    if (!eligibility.ok) {
      return res.status(eligibility.status).json({ message: eligibility.message });
    }

    // Normalize guide targetId to GuideProfile _id for consistent aggregation.
    let normalizedTargetId = targetId;
    if (targetType === 'guide' && eligibility.profile) {
      normalizedTargetId = eligibility.profile._id;
    }

    const photoList = Array.isArray(photos)
      ? photos
          .filter((p) => p && p.url)
          .slice(0, 3)
          .map((p) => ({ url: p.url, publicId: p.publicId || '' }))
      : [];

    const review = await Review.create({
      user: req.user.userId,
      targetType,
      targetId: normalizedTargetId,
      rating: ratingNum,
      comment: comment ? String(comment).trim() : '',
      photos: photoList,
    });

    if (targetType === 'guide' && eligibility.profile?.user) {
      await sendNotification({
        userId: eligibility.profile.user,
        type: 'review',
        subject: 'Bạn nhận được đánh giá mới',
        body: `Một khách hàng vừa để lại đánh giá ${ratingNum}/5 cho hồ sơ hướng dẫn viên của bạn. Cảm ơn bạn đã đồng hành.`,
        channel: 'both',
        link: '/guide/profile',
        metadata: { category: 'review_guide', reviewId: String(review._id) },
      });
    }

    if (targetType === 'tour') {
      const tour = await GuideTour.findById(targetId).populate('guideProfile', 'user');
      const targetUserId = tour?.guideProfile?.user || tour?.guide;
      if (targetUserId) {
        await sendNotification({
          userId: targetUserId,
          type: 'review',
          subject: 'Tour của bạn vừa được đánh giá',
          body: `Một người dùng vừa đánh giá tour của bạn với số điểm ${ratingNum}/5. Bạn có thể xem phản hồi trong dashboard.`,
          channel: 'both',
          link: '/guide/dashboard',
          metadata: { category: 'review_tour', reviewId: String(review._id), tourId: String(targetId) },
        });
      }
    }

    await refreshRatingAggregates({
      targetType,
      targetId: normalizedTargetId,
    });

    res.status(201).json({ review });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You already reviewed this item' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/reviews?targetType=&targetId=
const listReviews = async (req, res) => {
  try {
    const { targetType, targetId, page = 1, limit = 10 } = req.query;
    if (!targetType || !targetId) {
      return res.status(400).json({ message: 'targetType and targetId are required' });
    }

    // For guides, accept either profile id or user id.
    let matchIds = [targetId];
    if (targetType === 'guide') {
      const profile = await GuideProfile.findOne({
        $or: [{ _id: targetId }, { user: targetId }],
      });
      if (profile) {
        matchIds = [profile._id.toString(), profile.user.toString()];
      }
    }

    const objectIds = matchIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const filter = {
      targetType,
      targetId: objectIds.length > 1 ? { $in: objectIds } : objectIds[0] || targetId,
    };

    const reviews = await Review.find(filter)
      .populate('user', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const stats = await Review.aggregate([
      {
        $match: {
          targetType,
          targetId:
            objectIds.length > 1
              ? { $in: objectIds }
              : objectIds[0] || new mongoose.Types.ObjectId(targetId),
        },
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    res.json({
      reviews,
      avgRating: stats[0]?.avgRating
        ? Math.round(stats[0].avgRating * 10) / 10
        : 0,
      count: stats[0]?.count || 0,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/reviews/:id
const updateReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });
    if (review.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (req.body.rating != null) review.rating = req.body.rating;
    if (req.body.comment !== undefined) review.comment = req.body.comment;
    if (Array.isArray(req.body.photos)) {
      review.photos = req.body.photos
        .filter((p) => p && p.url)
        .slice(0, 3)
        .map((p) => ({ url: p.url, publicId: p.publicId || '' }));
    }
    await review.save();

    await refreshRatingAggregates({
      targetType: review.targetType,
      targetId: review.targetId,
    });

    res.json({ review });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/reviews/:id
const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });
    if (review.user.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { targetType, targetId } = review;
    await review.deleteOne();
    await refreshRatingAggregates({ targetType, targetId });

    res.json({ message: 'Review deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createReview, listReviews, updateReview, deleteReview, refreshRatingAggregates };
