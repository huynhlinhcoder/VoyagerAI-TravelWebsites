const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const {
  createTour,
  listMyTours,
  listPublishedTours,
  getTour,
  updateTour,
  setTourStatus,
  deleteTour,
  getTourRoster,
  markAttendance,
} = require('../controllers/guideTourController');
const { reportTour, listMyReports } = require('../controllers/tourReportController');

// Public marketplace
router.get('/', listPublishedTours);

// Guide workspace — only the owning guide. Admin moderation lives in /api/admin/tours.
router.get('/mine', auth, requireRole('guide'), listMyTours);
router.post('/', auth, requireRole('guide'), createTour);

// Tour reports (OQ12) — literal paths must precede /:id so "reports" isn't read as an id
router.get('/reports/my', auth, listMyReports);

// Soft-auth detail (owner can see drafts)
router.get('/:id', (req, res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return auth(req, res, () => getTour(req, res, next));
  }
  return getTour(req, res, next);
});

router.put('/:id', auth, requireRole('guide'), updateTour);
router.put('/:id/status', auth, requireRole('guide'), setTourStatus);
router.delete('/:id', auth, requireRole('guide'), deleteTour);

// Report a published tour (OQ12) — any authenticated user
router.post('/:id/report', auth, reportTour);

// Roster management (T54)
router.get('/:id/roster', auth, requireRole('guide'), getTourRoster);
router.put(
  '/:id/roster/:registrationId/attendance',
  auth,
  requireRole('guide'),
  markAttendance
);

module.exports = router;
