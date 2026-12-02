const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { mongoIdParam, validate } = require('../middleware/validate');
const {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/notificationController');

router.use(auth);
router.get('/', listMyNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', mongoIdParam, validate, markNotificationRead);

module.exports = router;
