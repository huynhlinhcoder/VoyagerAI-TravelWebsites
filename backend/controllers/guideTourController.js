const GuideTour = require('../models/GuideTour');
const GuideProfile = require('../models/GuideProfile');
const TourRegistration = require('../models/TourRegistration');
const {
  countActiveRegistrations,
  destroyTour,
  isOnModerationHold,
} = require('../services/tourLifecycle');

/**
 * Resolve the caller's approved GuideProfile. Returns null if not an approved guide.
 */
const getApprovedProfile = async (userId) => {
  return GuideProfile.findOne({ user: userId, status: 'approved' });
};

/**
 * POST /api/tours  (T51) — approved guide creates a draft tour
 */
const createTour = async (req, res) => {
  try {
    const profile = await getApprovedProfile(req.user.userId);
    if (!profile) {
      return res.status(403).json({ message: 'Only approved guides can create tours' });
    }

    const {
      title,
      description,
      destinationSlug,
      itineraryOutline,
      durationDays,
      pricePerPersonVnd,
      maxParticipants,
      coverPhotoUrl,
      coverPhotoPublicId,
      scheduledDates,
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'title is required' });
    }
    if (!durationDays || Number(durationDays) < 1) {
      return res.status(400).json({ message: 'durationDays must be >= 1' });
    }
    if (pricePerPersonVnd == null || Number(pricePerPersonVnd) <= 0) {
      return res.status(400).json({ message: 'pricePerPersonVnd must be greater than 0' });
    }
    if (!maxParticipants || Number(maxParticipants) < 1) {
      return res.status(400).json({ message: 'maxParticipants must be >= 1' });
    }

    const dates = Array.isArray(scheduledDates)
      ? scheduledDates
          .map((d) => {
            const date = new Date(d.date || d);
            if (Number.isNaN(date.getTime())) return null;
            return { date, seatsBooked: 0 };
          })
          .filter(Boolean)
      : [];

    const tour = await GuideTour.create({
      guide: req.user.userId,
      guideProfile: profile._id,
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      destinationSlug: destinationSlug
        ? String(destinationSlug).trim().toLowerCase()
        : '',
      itineraryOutline: Array.isArray(itineraryOutline)
        ? itineraryOutline.map(String)
        : [],
      durationDays: Number(durationDays),
      pricePerPersonVnd: Number(pricePerPersonVnd),
      maxParticipants: Number(maxParticipants),
      coverPhotoUrl: coverPhotoUrl || '',
      coverPhotoPublicId: coverPhotoPublicId || '',
      scheduledDates: dates,
      status: 'draft',
    });

    res.status(201).json({ tour });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/tours/mine  — guide's own tours (all statuses) (T51/T48)
 */
const listMyTours = async (req, res) => {
  try {
    const tours = await GuideTour.find({ guide: req.user.userId }).sort({
      updatedAt: -1,
    });
    res.json({ tours });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/tours  — public marketplace of published tours (T52)
 * Filters: destination, dateFrom, dateTo, minPrice, maxPrice, language, page, limit
 */
const listPublishedTours = async (req, res) => {
  try {
    const {
      destination,
      dateFrom,
      dateTo,
      minPrice,
      maxPrice,
      language,
      page = 1,
      limit = 12,
    } = req.query;

    const query = { status: 'published' };
    if (destination) {
      query.destinationSlug = String(destination).toLowerCase();
    }
    if (minPrice != null || maxPrice != null) {
      query.pricePerPersonVnd = {};
      if (minPrice != null) query.pricePerPersonVnd.$gte = Number(minPrice);
      if (maxPrice != null) query.pricePerPersonVnd.$lte = Number(maxPrice);
    }
    if (dateFrom || dateTo) {
      query['scheduledDates.date'] = {};
      if (dateFrom) query['scheduledDates.date'].$gte = new Date(dateFrom);
      if (dateTo) query['scheduledDates.date'].$lte = new Date(dateTo);
    }

    // Language filter requires a join on GuideProfile.
    let guideIds = null;
    if (language) {
      const profiles = await GuideProfile.find({
        status: 'approved',
        languages: { $regex: new RegExp(`^${language}$`, 'i') },
      }).select('user');
      guideIds = profiles.map((p) => p.user);
      if (!guideIds.length) {
        return res.json({ tours: [], total: 0, page: Number(page), pages: 0 });
      }
      query.guide = { $in: guideIds };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [tours, total] = await Promise.all([
      GuideTour.find(query)
        .populate('guide', 'name avatarUrl')
        .populate('guideProfile', 'bio languages pricePerDayVnd stats status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      GuideTour.countDocuments(query),
    ]);

    // Attach remaining seats per scheduled date for the marketplace UI.
    const enriched = tours.map((t) => {
      const obj = t.toObject();
      obj.scheduledDates = (obj.scheduledDates || []).map((sd) => ({
        ...sd,
        remainingSeats: Math.max(0, t.maxParticipants - (sd.seatsBooked || 0)),
      }));
      return obj;
    });

    res.json({
      tours: enriched,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/tours/:id  — public detail if published; the owning guide also sees drafts (T52).
 * Admins inspect drafts through /api/admin/tours.
 */
const getTour = async (req, res) => {
  try {
    const tour = await GuideTour.findById(req.params.id)
      .populate('guide', 'name avatarUrl')
      .populate(
        'guideProfile',
        'bio languages pricePerDayVnd stats status achievements'
      );

    if (!tour) return res.status(404).json({ message: 'Tour not found' });

    const isOwner =
      req.user && tour.guide && tour.guide._id.toString() === req.user.userId;
    if (tour.status !== 'published' && !isOwner) {
      return res.status(404).json({ message: 'Tour not found' });
    }

    const obj = tour.toObject();
    obj.scheduledDates = (obj.scheduledDates || []).map((sd) => ({
      ...sd,
      remainingSeats: Math.max(0, tour.maxParticipants - (sd.seatsBooked || 0)),
    }));

    res.json({ tour: obj });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/tours/:id  — guide updates own tour (T51)
 */
const updateTour = async (req, res) => {
  try {
    const tour = await GuideTour.findById(req.params.id).select(
      '+coverPhotoPublicId'
    );
    if (!tour) return res.status(404).json({ message: 'Tour not found' });
    if (tour.guide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.body.maxParticipants !== undefined) {
      const nextCapacity = Number(req.body.maxParticipants);
      const bookedSeats = Math.max(
        0,
        ...(tour.scheduledDates || []).map((scheduled) => scheduled.seatsBooked || 0)
      );
      if (!Number.isInteger(nextCapacity) || nextCapacity < 1 || nextCapacity < bookedSeats) {
        return res.status(400).json({
          message: `maxParticipants cannot be lower than booked seats (${bookedSeats})`,
        });
      }
    }
    if (req.body.pricePerPersonVnd !== undefined && Number(req.body.pricePerPersonVnd) <= 0) {
      return res.status(400).json({ message: 'pricePerPersonVnd must be greater than 0' });
    }

    const allowed = [
      'title',
      'description',
      'destinationSlug',
      'itineraryOutline',
      'durationDays',
      'pricePerPersonVnd',
      'maxParticipants',
      'coverPhotoUrl',
      'coverPhotoPublicId',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        if (key === 'destinationSlug' && req.body[key]) {
          tour[key] = String(req.body[key]).trim().toLowerCase();
        } else {
          tour[key] = req.body[key];
        }
      }
    }

    // Replace scheduled dates only when explicitly provided (full replace).
    // Do not wipe seatsBooked on existing dates that still match.
    if (Array.isArray(req.body.scheduledDates)) {
      const incoming = req.body.scheduledDates;
      const activeRegistrations = await countActiveRegistrations(tour._id);
      const currentSchedule = (tour.scheduledDates || [])
        .map((scheduled) => `${scheduled._id}:${new Date(scheduled.date).getTime()}`)
        .sort();
      const requestedSchedule = incoming
        .map((scheduled) => `${scheduled._id || 'new'}:${new Date(scheduled.date || scheduled).getTime()}`)
        .sort();
      if (activeRegistrations > 0 && JSON.stringify(currentSchedule) !== JSON.stringify(requestedSchedule)) {
        return res.status(409).json({
          message: 'Cannot change scheduled dates while the tour has active registrations',
        });
      }
      const existingById = new Map(
        (tour.scheduledDates || []).map((sd) => [sd._id.toString(), sd])
      );

      tour.scheduledDates = incoming
        .map((d) => {
          if (d._id && existingById.has(String(d._id))) {
            const prev = existingById.get(String(d._id));
            if (d.date) prev.date = new Date(d.date);
            return prev;
          }
          const date = new Date(d.date || d);
          if (Number.isNaN(date.getTime())) return null;
          return { date, seatsBooked: 0 };
        })
        .filter(Boolean);
    }

    await tour.save();
    res.json({ tour });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/tours/:id/publish  |  PUT /api/tours/:id/unpublish  (T51)
 */
const setTourStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['draft', 'published'].includes(status)) {
      return res.status(400).json({ message: 'status must be draft or published' });
    }

    const tour = await GuideTour.findById(req.params.id);
    if (!tour) return res.status(404).json({ message: 'Tour not found' });
    if (tour.guide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (status === 'published' && isOnModerationHold(tour)) {
      return res.status(403).json({
        code: 'tour.moderation_hold',
        message: `This tour is on moderation hold${
          tour.moderationHold.reason ? `: ${tour.moderationHold.reason}` : ''
        }. Contact the admin team to release it.`,
      });
    }

    if (status === 'published') {
      if (!tour.scheduledDates || tour.scheduledDates.length === 0) {
        return res.status(400).json({
          message: 'Add at least one scheduled date before publishing',
        });
      }
      if (!tour.title || tour.pricePerPersonVnd == null || tour.pricePerPersonVnd <= 0) {
        return res.status(400).json({ message: 'Tour is incomplete' });
      }
    }

    tour.status = status;
    await tour.save();
    res.json({ tour, message: `Tour ${status}` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * DELETE /api/tours/:id — owning guide only. Same rule as admin delete (tourLifecycle).
 */
const deleteTour = async (req, res) => {
  try {
    const tour = await GuideTour.findById(req.params.id);
    if (!tour) return res.status(404).json({ message: 'Tour not found' });
    if (tour.guide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await destroyTour(tour);
    res.json({ message: 'Tour deleted' });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/tours/:id/roster?scheduledDateId=  (T54)
 * Guide sees confirmed registrants for a scheduled date (no raw payment details).
 */
const getTourRoster = async (req, res) => {
  try {
    const tour = await GuideTour.findById(req.params.id);
    if (!tour) return res.status(404).json({ message: 'Tour not found' });
    if (tour.guide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { scheduledDateId } = req.query;
    const query = {
      tour: tour._id,
      status: { $in: ['confirmed', 'completed'] },
    };
    if (scheduledDateId) query.scheduledDateId = scheduledDateId;

    const registrations = await TourRegistration.find(query)
      .populate('user', 'name email avatarUrl')
      .select(
        'user numSeats scheduledDate scheduledDateId status attendance attendanceMarkedAt totalCostVnd createdAt'
      )
      .sort({ scheduledDate: 1, createdAt: 1 });

    // Group by scheduled date for the roster UI.
    const byDate = {};
    for (const reg of registrations) {
      const key = reg.scheduledDateId.toString();
      if (!byDate[key]) {
        byDate[key] = {
          scheduledDateId: reg.scheduledDateId,
          scheduledDate: reg.scheduledDate,
          registrants: [],
          totalSeats: 0,
        };
      }
      byDate[key].registrants.push({
        registrationId: reg._id,
        user: reg.user
          ? { _id: reg.user._id, name: reg.user.name, email: reg.user.email, avatarUrl: reg.user.avatarUrl }
          : null,
        numSeats: reg.numSeats,
        status: reg.status,
        attendance: reg.attendance,
        // Contact only — never expose gateway transaction IDs / payment raw data.
      });
      byDate[key].totalSeats += reg.numSeats;
    }

    res.json({
      tour: {
        _id: tour._id,
        title: tour.title,
        maxParticipants: tour.maxParticipants,
        scheduledDates: tour.scheduledDates,
      },
      roster: Object.values(byDate),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/tours/:id/roster/:registrationId/attendance  (T54)
 * Mark attendance / no-show after the scheduled date has passed.
 */
const markAttendance = async (req, res) => {
  try {
    const { attendance } = req.body;
    if (!['attended', 'no_show'].includes(attendance)) {
      return res.status(400).json({ message: 'attendance must be attended or no_show' });
    }

    const tour = await GuideTour.findById(req.params.id);
    if (!tour) return res.status(404).json({ message: 'Tour not found' });
    if (tour.guide.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const registration = await TourRegistration.findOne({
      _id: req.params.registrationId,
      tour: tour._id,
      status: { $in: ['confirmed', 'completed'] },
    });
    if (!registration) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    // Only allow after the scheduled date has passed (end of that calendar day).
    const dayEnd = new Date(registration.scheduledDate);
    dayEnd.setHours(23, 59, 59, 999);
    if (Date.now() < dayEnd.getTime()) {
      return res.status(400).json({
        message: 'Attendance can only be marked after the tour date has passed',
      });
    }

    registration.attendance = attendance;
    registration.attendanceMarkedAt = new Date();
    if (attendance === 'attended' && registration.status === 'confirmed') {
      registration.status = 'completed';
    }
    await registration.save();

    res.json({ registration, message: `Marked as ${attendance}` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createTour,
  listMyTours,
  listPublishedTours,
  getTour,
  updateTour,
  setTourStatus,
  deleteTour,
  getTourRoster,
  markAttendance,
};
