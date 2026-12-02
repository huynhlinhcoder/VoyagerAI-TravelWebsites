const GuideTour = require('../models/GuideTour');
const TourReport = require('../models/TourReport');

/**
 * POST /api/tours/:id/report  (OQ12)
 * Authenticated user flags a published tour.
 */
const reportTour = async (req, res) => {
  try {
    const { reason, detail } = req.body;
    const tour = await GuideTour.findById(req.params.id);

    if (!tour || tour.status !== 'published') {
      return res.status(404).json({ message: 'Published tour not found' });
    }

    if (tour.guide.toString() === req.user.userId) {
      return res.status(400).json({ message: 'Guides cannot report their own tours' });
    }

    const existing = await TourReport.findOne({
      tour: tour._id,
      reporter: req.user.userId,
      status: 'open',
    });
    if (existing) {
      return res.status(409).json({ message: 'You already have an open report for this tour' });
    }

    const report = await TourReport.create({
      tour: tour._id,
      guide: tour.guide,
      reporter: req.user.userId,
      reason,
      detail: detail ? String(detail).trim() : '',
    });

    res.status(201).json({ report, message: 'Report submitted for admin review' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You already have an open report for this tour' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/tours/reports/my
 */
const listMyReports = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const query = { reporter: req.user.userId };

    const reports = await TourReport.find(query)
      .populate('tour', 'title coverPhotoUrl status destinationSlug')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await TourReport.countDocuments(query);
    res.json({ reports, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { reportTour, listMyReports };
