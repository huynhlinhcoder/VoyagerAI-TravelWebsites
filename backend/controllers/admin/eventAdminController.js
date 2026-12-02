const Event = require('../../models/Event');
const { broadcastNotification } = require('../../services/notificationService');

const eventLink = (eventId) => `/events/${eventId}`;

const notifyEventChange = async ({ action, event }) => {
  const eventTitle = event.title || 'Sự kiện mới';
  const messages = {
    created: `Sự kiện "${eventTitle}" vừa được thêm vào VoyagerAI. Hãy xem thông tin và lên kế hoạch cho chuyến đi của bạn.`,
    updated: `Sự kiện "${eventTitle}" vừa được cập nhật. Vui lòng kiểm tra lại thời gian và địa điểm nếu bạn đang quan tâm.`,
    deleted: `Sự kiện "${eventTitle}" đã bị gỡ khỏi VoyagerAI.`,
  };

  await broadcastNotification({
    type: 'event',
    subject: action === 'created' ? 'Có sự kiện mới' : action === 'updated' ? 'Sự kiện đã được cập nhật' : 'Sự kiện đã bị gỡ',
    body: messages[action],
    link: action === 'deleted' ? '/events' : eventLink(event._id),
    metadata: { category: `event_${action}`, eventId: String(event._id) },
  });
};

// GET /api/admin/events
const listEvents = async (req, res) => {
  try {
    const { destination, category, page = 1, limit = 20 } = req.query;
    const query = {};
    if (destination) query.destination = destination;
    if (category) query.category = category;

    const events = await Event.find(query)
      .populate('destination', 'name slug')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Event.countDocuments(query);
    res.json({ events, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/admin/events
const createEvent = async (req, res) => {
  try {
    const { title, destination, date, category } = req.body;
    if (!title || !date) {
      return res.status(400).json({ message: 'title and date are required' });
    }
    const event = await Event.create(req.body);
    await notifyEventChange({ action: 'created', event });
    res.status(201).json({ event });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/events/:id
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!event) return res.status(404).json({ message: 'Event not found' });
    await notifyEventChange({ action: 'updated', event });
    res.json({ event });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/events/:id
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    await notifyEventChange({ action: 'deleted', event });
    res.json({ message: 'Event deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { listEvents, createEvent, updateEvent, deleteEvent };
