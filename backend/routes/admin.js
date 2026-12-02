const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');

const {
  listDestinations, createDestination, updateDestination, deleteDestination,
  listPlaces, createPlace, updatePlace, deletePlace,
} = require('../controllers/admin/destinationAdminController');

const {
  listEvents, createEvent, updateEvent, deleteEvent,
} = require('../controllers/admin/eventAdminController');

const {
  listUsers, lockUser, unlockUser, deleteUser, dashboard, listTransactions,
} = require('../controllers/admin/userAdminController');

const {
  listGuideApplications, approveGuide, rejectGuide,
} = require('../controllers/admin/guideAdminController');

const {
  listTours, unpublishTour, releaseTour, deleteTour, listTourReports, resolveTourReport,
} = require('../controllers/admin/tourAdminController');

// All admin routes require auth + admin role
router.use(auth, requireRole('admin'));

// Dashboard
router.get('/dashboard', dashboard);

// Guide lifecycle (T45) — the ONLY way the guide role is granted or revoked.
// approve: profile approved + role=guide. reject: on an approved profile it
// revokes the role and unpublishes the guide's tours.
router.get('/guides', listGuideApplications);
router.put('/guides/:id/approve', approveGuide);
router.put('/guides/:id/reject', rejectGuide);

// Destinations
router.get('/destinations', listDestinations);
router.post('/destinations', createDestination);
router.put('/destinations/:id', updateDestination);
router.delete('/destinations/:id', deleteDestination);

// Places
router.get('/places', listPlaces);
router.post('/places', createPlace);
router.put('/places/:id', updatePlace);
router.delete('/places/:id', deletePlace);

// Events
router.get('/events', listEvents);
router.post('/events', createEvent);
router.put('/events/:id', updateEvent);
router.delete('/events/:id', deleteEvent);

// Users
router.get('/users', listUsers);
router.put('/users/:id/lock', lockUser);
router.put('/users/:id/unlock', unlockUser);
router.delete('/users/:id', deleteUser);

// Transactions
router.get('/transactions', listTransactions);

// Tour moderation (OQ12) — literal /tour-reports before /tours/:id
router.get('/tour-reports', listTourReports);
router.put('/tour-reports/:id/resolve', resolveTourReport);
router.get('/tours', listTours);
router.put('/tours/:id/unpublish', unpublishTour); // off sale + moderation hold
router.put('/tours/:id/release', releaseTour); // lift the hold
router.delete('/tours/:id', deleteTour);

module.exports = router;
