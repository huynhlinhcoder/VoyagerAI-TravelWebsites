const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { assertTripAccess, sendTripAccessError } = require('../utils/tripAccess');
const {
  chatWithAssistant,
  getGuideRepliesForTrip,
} = require('../services/chatAssistantService');

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: 'Chat rate limit exceeded. Please wait.',
  keyGenerator: (req) => `chat:${req.user?.userId || req.ip}`,
});

router.use(auth, chatLimiter);

// POST /api/chat
// Body: { tripId, question, currentLocation?, forwardToGuide? }
router.post('/', async (req, res) => {
  try {
    const { tripId, question, currentLocation, forwardToGuide } = req.body;
    if (!tripId || !question) {
      return res.status(400).json({ message: 'tripId and question are required' });
    }

    // Owner + accepted members may use the assistant; only the owner (who holds
    // the guide booking) may forward a question to the guide.
    const trip = await assertTripAccess(tripId, req.user);
    if (forwardToGuide && trip.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Only the trip owner can forward questions to the guide' });
    }
    await trip.populate('destination', 'name');

    const result = await chatWithAssistant({
      tripId,
      destinationId: trip.destination._id,
      question,
      userId: req.user.userId,
      forwardToGuide: Boolean(forwardToGuide),
      tripContext: {
        summary: `${trip.numDays}-day trip to ${trip.destination.name}, budget ${trip.budget} ${trip.currency}`,
        currentLocation: currentLocation || null,
      },
    });

    res.json(result);
  } catch (error) {
    sendTripAccessError(res, error);
  }
});

// GET /api/chat/guide-replies?tripId=  — user's forwarded Qs + guide answers (T49)
router.get('/guide-replies', async (req, res) => {
  try {
    const { tripId } = req.query;
    if (!tripId) return res.status(400).json({ message: 'tripId is required' });

    await assertTripAccess(tripId, req.user);

    const messages = await getGuideRepliesForTrip(tripId, req.user.userId);
    res.json({ messages });
  } catch (error) {
    sendTripAccessError(res, error);
  }
});

module.exports = router;
