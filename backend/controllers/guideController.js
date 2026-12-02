const GuideProfile = require('../models/GuideProfile');
const GuideBooking = require('../models/GuideBooking');
const GuideTour = require('../models/GuideTour');
const GuideMessage = require('../models/GuideMessage');
const User = require('../models/User');
const Destination = require('../models/Destination');

/**
 * Helper: recompute credibility aggregates on a GuideProfile (T50).
 * Call after booking responses, tour completions, or new reviews.
 */
const recomputeGuideStats = async (guideUserId) => {
  const profile = await GuideProfile.findOne({ user: guideUserId });
  if (!profile) return null;

  const Review = require('../models/Review');
  const TourRegistration = require('../models/TourRegistration');

  // Reviews targeting this guide (private bookings) OR their tours.
  const tourIds = await GuideTour.find({ guide: guideUserId }).distinct('_id');
  const ratingAgg = await Review.aggregate([
    {
      $match: {
        $or: [
          { targetType: 'guide', targetId: profile._id },
          { targetType: 'guide', targetId: guideUserId },
          ...(tourIds.length
            ? [{ targetType: 'tour', targetId: { $in: tourIds } }]
            : []),
        ],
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

  const acceptedCount = await GuideBooking.countDocuments({
    guide: guideUserId,
    status: { $in: ['accepted', 'completed'] },
  });
  const declinedCount = await GuideBooking.countDocuments({
    guide: guideUserId,
    status: 'declined',
  });
  const completedBookings = await GuideBooking.countDocuments({
    guide: guideUserId,
    status: 'completed',
  });
  const completedTours = await TourRegistration.countDocuments({
    guide: guideUserId,
    status: 'completed',
  });

  profile.stats = {
    avgRating: ratingAgg[0]?.avgRating
      ? Math.round(ratingAgg[0].avgRating * 10) / 10
      : 0,
    reviewCount: ratingAgg[0]?.reviewCount || 0,
    completedBookings,
    completedTours,
    acceptedCount,
    declinedCount,
  };
  await profile.save();
  return profile;
};

/**
 * POST /api/guides/apply  (T44)
 * Any logged-in user can apply. Role stays 'user' until admin approval (T45).
 * Re-apply after rejection updates the same GuideProfile.
 */
const applyAsGuide = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'locked') {
      return res.status(403).json({ message: 'Account is locked' });
    }
    if (user.role === 'guide') {
      return res.status(400).json({ message: 'You are already an approved guide' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Admin accounts cannot apply as guides' });
    }

    const {
      bio,
      languages,
      destinations,
      pricePerDayVnd,
      certificationImages,
      achievements,
    } = req.body;

    if (!bio || !String(bio).trim()) {
      return res.status(400).json({ message: 'bio is required' });
    }
    if (!Array.isArray(languages) || languages.length === 0) {
      return res.status(400).json({ message: 'At least one language is required' });
    }
    if (pricePerDayVnd == null || Number(pricePerDayVnd) < 0) {
      return res.status(400).json({ message: 'pricePerDayVnd must be >= 0' });
    }

    // Validate destination ObjectIds if provided.
    let destIds = [];
    if (Array.isArray(destinations) && destinations.length) {
      destIds = destinations;
      const count = await Destination.countDocuments({ _id: { $in: destIds } });
      if (count !== destIds.length) {
        return res.status(400).json({ message: 'One or more destinations are invalid' });
      }
    }

    const existing = await GuideProfile.findOne({ user: userId });
    if (existing && existing.status === 'pending') {
      return res.status(409).json({
        message: 'You already have a pending application',
        profile: existing,
      });
    }
    if (existing && existing.status === 'approved') {
      return res.status(400).json({ message: 'You are already an approved guide' });
    }

    const payload = {
      bio: String(bio).trim(),
      languages: languages.map((l) => String(l).trim()).filter(Boolean),
      destinations: destIds,
      pricePerDayVnd: Number(pricePerDayVnd),
      certificationImages: Array.isArray(certificationImages)
        ? certificationImages
            .filter((c) => c && c.url)
            .map((c) => ({ url: c.url, publicId: c.publicId || '' }))
        : [],
      achievements: Array.isArray(achievements)
        ? achievements
            .filter((a) => a && a.title)
            .map((a) => ({
              title: String(a.title).trim(),
              issuer: a.issuer ? String(a.issuer).trim() : '',
              year: a.year != null ? Number(a.year) : undefined,
              proofImageUrl: a.proofImageUrl || '',
            }))
        : [],
      status: 'pending',
      rejectionReason: '',
      approvedAt: undefined,
      approvedBy: undefined,
    };

    let profile;
    if (existing) {
      // Re-apply after rejection.
      Object.assign(existing, payload);
      profile = await existing.save();
    } else {
      profile = await GuideProfile.create({ user: userId, ...payload });
    }

    // Role is NEVER flipped here — only admin approval (T45) does that.
    res.status(201).json({
      profile,
      message: 'Application submitted. Awaiting admin approval.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guides  — public directory of APPROVED guides only (T46)
 * Filters: destination, language, minPrice, maxPrice, page, limit
 */
const listGuides = async (req, res) => {
  try {
    const {
      destination,
      language,
      minPrice,
      maxPrice,
      page = 1,
      limit = 12,
    } = req.query;

    const query = { status: 'approved' };
    if (destination) query.destinations = destination;
    if (language) query.languages = { $regex: new RegExp(`^${language}$`, 'i') };
    if (minPrice != null || maxPrice != null) {
      query.pricePerDayVnd = {};
      if (minPrice != null) query.pricePerDayVnd.$gte = Number(minPrice);
      if (maxPrice != null) query.pricePerDayVnd.$lte = Number(maxPrice);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [profiles, total] = await Promise.all([
      GuideProfile.find(query)
        .populate('user', 'name avatarUrl')
        .populate('destinations', 'name slug')
        .sort({ 'stats.avgRating': -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      GuideProfile.countDocuments(query),
    ]);

    res.json({
      guides: profiles,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guides/:id  — public profile of an approved guide (T46/T50)
 * :id can be GuideProfile _id or User _id.
 */
const getGuideProfile = async (req, res) => {
  try {
    const { id } = req.params;
    let profile = await GuideProfile.findById(id)
      .populate('user', 'name avatarUrl role')
      .populate('destinations', 'name slug country');

    if (!profile) {
      profile = await GuideProfile.findOne({ user: id })
        .populate('user', 'name avatarUrl role')
        .populate('destinations', 'name slug country');
    }

    if (!profile) return res.status(404).json({ message: 'Guide not found' });

    // Only approved guides are public; the applicant can still view their own
    // pending/rejected profile. Admins review applications via /api/admin/guides.
    const isOwner =
      req.user && profile.user && profile.user._id.toString() === req.user.userId;
    if (profile.status !== 'approved' && !isOwner) {
      return res.status(404).json({ message: 'Guide not found' });
    }

    // Published tours for this guide (T46 once T51 exists).
    const tours = await GuideTour.find({
      guide: profile.user._id,
      status: 'published',
    })
      .select(
        'title description destinationSlug durationDays pricePerPersonVnd coverPhotoUrl scheduledDates stats'
      )
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      profile,
      tours,
      credibility: {
        verified: profile.status === 'approved',
        avgRating: profile.stats?.avgRating || 0,
        reviewCount: profile.stats?.reviewCount || 0,
        completedBookings: profile.stats?.completedBookings || 0,
        completedTours: profile.stats?.completedTours || 0,
        responseRate: profile.responseRate,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guides/me  — own application / profile (auth)
 */
const getMyGuideProfile = async (req, res) => {
  try {
    const profile = await GuideProfile.findOne({ user: req.user.userId })
      .populate('destinations', 'name slug')
      .populate('user', 'name avatarUrl role');
    if (!profile) {
      return res.status(404).json({ message: 'No guide application found' });
    }
    res.json({ profile });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/guides/me  — approved guide edits own profile (T48)
 */
const updateMyGuideProfile = async (req, res) => {
  try {
    // Route already requires role 'guide'; the profile must also be approved.
    const profile = await GuideProfile.findOne({ user: req.user.userId });
    if (!profile) return res.status(404).json({ message: 'Guide profile not found' });
    if (profile.status !== 'approved') {
      return res.status(403).json({ message: 'Only approved guides can edit profile' });
    }

    const allowed = [
      'bio',
      'languages',
      'destinations',
      'pricePerDayVnd',
      'achievements',
      'certificationImages',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) profile[key] = req.body[key];
    }

    await profile.save();
    res.json({ profile });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guides/me/dashboard  — guide-only dashboard (T48)
 * Private bookings + own tours + pending messages in one place.
 */
const getGuideDashboard = async (req, res) => {
  try {
    const guideId = req.user.userId;
    const profile = await GuideProfile.findOne({ user: guideId }).populate(
      'destinations',
      'name slug'
    );
    if (!profile) {
      return res.status(404).json({ message: 'Guide profile not found' });
    }

    const [pendingBookings, acceptedBookings, pastBookings, tours, messages] =
      await Promise.all([
        GuideBooking.find({ guide: guideId, status: 'pending' })
          .populate('user', 'name avatarUrl')
          .populate({
            path: 'trip',
            select: 'title numDays startDate budget destination',
            populate: { path: 'destination', select: 'name slug' },
          })
          .sort({ createdAt: -1 }),
        GuideBooking.find({ guide: guideId, status: 'accepted' })
          .populate('user', 'name avatarUrl')
          .populate({
            path: 'trip',
            select: 'title numDays startDate budget destination',
            populate: { path: 'destination', select: 'name slug' },
          })
          .sort({ startDate: 1 }),
        GuideBooking.find({
          guide: guideId,
          status: { $in: ['completed', 'declined', 'cancelled'] },
        })
          .populate('user', 'name avatarUrl')
          .populate('trip', 'title numDays')
          .sort({ updatedAt: -1 })
          .limit(20),
        GuideTour.find({ guide: guideId }).sort({ updatedAt: -1 }),
        GuideMessage.find({ toGuide: guideId, status: 'pending' })
          .populate('fromUser', 'name')
          .populate('trip', 'title')
          .sort({ createdAt: -1 })
          .limit(30),
      ]);

    res.json({
      profile,
      bookings: {
        pending: pendingBookings,
        accepted: acceptedBookings,
        past: pastBookings,
      },
      tours,
      pendingMessages: messages,
      rating: {
        avg: profile.stats?.avgRating || 0,
        count: profile.stats?.reviewCount || 0,
        responseRate: profile.responseRate,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guides/me/messages  — list messages for guide (T49)
 * POST reply: PUT /api/guides/me/messages/:id
 */
const listGuideMessages = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { toGuide: req.user.userId };
    if (status) query.status = status;

    const messages = await GuideMessage.find(query)
      .populate('fromUser', 'name avatarUrl')
      .populate('trip', 'title')
      .populate('booking', 'startDate endDate status')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await GuideMessage.countDocuments(query);
    res.json({ messages, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

const replyGuideMessage = async (req, res) => {
  try {
    const { answer } = req.body;
    if (!answer || !String(answer).trim()) {
      return res.status(400).json({ message: 'answer is required' });
    }

    const message = await GuideMessage.findById(req.params.id);
    if (!message) return res.status(404).json({ message: 'Message not found' });
    if (message.toGuide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    message.answer = String(answer).trim();
    message.status = 'answered';
    message.answeredAt = new Date();
    await message.save();

    res.json({ message });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/guides/suggest?tripId=  — guides matching a trip's destination (T47)
 */
const suggestGuidesForTrip = async (req, res) => {
  try {
    const { assertTripAccess } = require('../utils/tripAccess');
    const { tripId } = req.query;
    if (!tripId) return res.status(400).json({ message: 'tripId is required' });

    // Only the trip owner books guides, so only the owner gets suggestions.
    let trip;
    try {
      trip = await assertTripAccess(tripId, req.user, { requireOwner: true });
    } catch (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }

    const guides = await GuideProfile.find({
      status: 'approved',
      destinations: trip.destination,
    })
      .populate('user', 'name avatarUrl')
      .sort({ 'stats.avgRating': -1, pricePerDayVnd: 1 })
      .limit(20);

    res.json({ guides });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  applyAsGuide,
  listGuides,
  getGuideProfile,
  getMyGuideProfile,
  updateMyGuideProfile,
  getGuideDashboard,
  listGuideMessages,
  replyGuideMessage,
  suggestGuidesForTrip,
  recomputeGuideStats,
};
