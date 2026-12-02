const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const {
  applyAsGuide,
  listGuides,
  getGuideProfile,
  getMyGuideProfile,
  updateMyGuideProfile,
  getGuideDashboard,
  listGuideMessages,
  replyGuideMessage,
  suggestGuidesForTrip,
} = require('../controllers/guideController');

// Public directory
router.get('/', listGuides);

// "me" routes — must be before /:id.
// GET /me is open to applicants (role user) so they can follow their application;
// everything else is the approved guide's own workspace. Admins are not guides.
router.get('/me', auth, getMyGuideProfile);
router.put('/me', auth, requireRole('guide'), updateMyGuideProfile);
router.get('/me/dashboard', auth, requireRole('guide'), getGuideDashboard);
router.get('/me/messages', auth, requireRole('guide'), listGuideMessages);
router.put(
  '/me/messages/:id',
  auth,
  requireRole('guide'),
  replyGuideMessage
);

// Suggestions for a trip (auth)
router.get('/suggest', auth, suggestGuidesForTrip);

// Apply to become a guide (any logged-in user)
router.post('/apply', auth, applyAsGuide);

// Public profile — optional auth so an applicant can view their own pending profile
router.get('/:id', (req, res, next) => {
  // Soft-auth: attach user if token present, but don't require it.
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return auth(req, res, () => getGuideProfile(req, res, next));
  }
  return getGuideProfile(req, res, next);
});

module.exports = router;
