const GuideTour = require('../../models/GuideTour');
const TourReport = require('../../models/TourReport');
const { sendNotification } = require('../../services/notificationService');
const {
  placeModerationHold,
  releaseModerationHold,
  destroyTour,
  isOnModerationHold,
} = require('../../services/tourLifecycle');

const notifyGuide = (tour, subject, body, category) =>
  sendNotification({
    userId: tour.guide,
    type: 'system',
    subject,
    body,
    channel: 'both',
    link: '/guide/tours',
    metadata: { category, tourId: tour._id.toString() },
  }).catch(() => {});

const notifyHold = (tour, reason) =>
  notifyGuide(
    tour,
    'Tour bị tạm dừng mở bán',
    `Tour "${tour.title}" đã bị quản trị viên tạm dừng mở bán. Lý do: ${reason}. ` +
      'Bạn có thể chỉnh sửa tour nhưng chưa thể mở bán lại cho tới khi quản trị viên gỡ khóa.',
    'tour_moderation_hold'
  );

/**
 * GET /api/admin/tours  — list all tours for moderation
 */
const listTours = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, guide, destination } = req.query;
    const query = {};
    if (status) query.status = status;
    if (guide) query.guide = guide;
    if (destination) query.destinationSlug = String(destination).toLowerCase();

    const tours = await GuideTour.find(query)
      .populate('guide', 'name email')
      .sort({ updatedAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await GuideTour.countDocuments(query);
    res.json({ tours, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/admin/tours/:id/unpublish  body: { reason }
 * Take the tour off sale and place it on moderation hold.
 */
const unpublishTour = async (req, res) => {
  try {
    const reason = String(req.body.reason || '').trim() || 'Admin moderation';
    const tour = await GuideTour.findById(req.params.id);
    if (!tour) return res.status(404).json({ message: 'Tour not found' });

    await placeModerationHold(tour, { adminId: req.user.userId, reason });
    await notifyHold(tour, reason);

    res.json({ tour, message: 'Tour unpublished and placed on moderation hold' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/admin/tours/:id/release — lift the moderation hold.
 * The tour stays in draft; the guide republishes it when ready.
 */
const releaseTour = async (req, res) => {
  try {
    const tour = await GuideTour.findById(req.params.id);
    if (!tour) return res.status(404).json({ message: 'Tour not found' });
    if (!isOnModerationHold(tour)) {
      return res.status(400).json({ message: 'Tour is not on moderation hold' });
    }

    await releaseModerationHold(tour);
    await notifyGuide(
      tour,
      'Tour đã được gỡ khóa kiểm duyệt',
      `Tour "${tour.title}" đã được gỡ khóa. Bạn có thể kiểm tra lại và mở bán khi sẵn sàng.`,
      'tour_moderation_released'
    );

    res.json({ tour, message: 'Moderation hold released' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * DELETE /api/admin/tours/:id  — same rule as the guide's own delete:
 * blocked while customers hold seats/payments (unpublish instead).
 */
const deleteTour = async (req, res) => {
  try {
    const tour = await GuideTour.findById(req.params.id);
    if (!tour) return res.status(404).json({ message: 'Tour not found' });

    await destroyTour(tour);
    res.json({ message: 'Tour deleted' });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/admin/tour-reports
 */
const listTourReports = async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'open' } = req.query;
    const query = {};
    if (status) query.status = status;

    const reports = await TourReport.find(query)
      .populate('tour', 'title coverPhotoUrl status destinationSlug moderationHold')
      .populate('guide', 'name email')
      .populate('reporter', 'name email')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await TourReport.countDocuments(query);
    res.json({ reports, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/admin/tour-reports/:id/resolve
 * body: { action: 'dismiss' | 'unpublish', resolution? }
 * 'unpublish' places the tour on moderation hold (same as /tours/:id/unpublish).
 */
const resolveTourReport = async (req, res) => {
  try {
    const { action, resolution } = req.body;
    const report = await TourReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    if (report.status !== 'open') {
      return res.status(400).json({ message: `Report is already ${report.status}` });
    }

    if (action === 'unpublish') {
      const reason = resolution || 'Tour unpublished due to report';
      const tour = await GuideTour.findById(report.tour);
      if (tour) {
        await placeModerationHold(tour, { adminId: req.user.userId, reason });
        await notifyHold(tour, reason);
      }
      report.status = 'resolved';
      report.resolution = reason;
    } else {
      report.status = 'dismissed';
      report.resolution = resolution || 'Report dismissed — no action taken';
    }

    report.resolvedBy = req.user.userId;
    report.resolvedAt = new Date();
    await report.save();

    res.json({ report, message: `Report ${report.status}` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  listTours,
  unpublishTour,
  releaseTour,
  deleteTour,
  listTourReports,
  resolveTourReport,
};
