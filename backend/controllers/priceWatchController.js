const PriceWatch = require('../models/PriceWatch');
const Destination = require('../models/Destination');

/**
 * T38a — User creates a flight/hotel price watch.
 * Price API integration is blocked on OQ5; the watch is stored and the cron
 * job (priceCheckJob) will notify once a price source is wired.
 *
 * POST /api/price-watches
 */
const createWatch = async (req, res) => {
  try {
    const { destinationId, type, checkIn, checkOut, threshold } = req.body;

    if (!destinationId || !type || !checkIn) {
      return res.status(400).json({
        message: 'destinationId, type, and checkIn are required',
      });
    }

    if (!['flight', 'hotel'].includes(type)) {
      return res.status(400).json({ message: 'type must be flight or hotel' });
    }

    const destination = await Destination.findById(destinationId);
    if (!destination) {
      return res.status(404).json({ message: 'Destination not found' });
    }

    const checkInDate = new Date(checkIn);
    if (Number.isNaN(checkInDate.getTime())) {
      return res.status(400).json({ message: 'checkIn must be a valid date' });
    }

    let checkOutDate;
    if (checkOut) {
      checkOutDate = new Date(checkOut);
      if (Number.isNaN(checkOutDate.getTime()) || checkOutDate < checkInDate) {
        return res.status(400).json({ message: 'checkOut must be on or after checkIn' });
      }
    }

    const watch = await PriceWatch.create({
      user: req.user.userId,
      destination: destinationId,
      type,
      dates: {
        checkIn: checkInDate,
        checkOut: checkOutDate,
      },
      threshold: threshold != null ? Number(threshold) : 10,
      active: true,
    });

    res.status(201).json({
      watch,
      message:
        'Price watch created. Notifications will fire once a price API is configured (OQ5).',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/price-watches
 */
const listMyWatches = async (req, res) => {
  try {
    const { page = 1, limit = 20, active } = req.query;
    const query = { user: req.user.userId };
    if (active === 'true') query.active = true;
    if (active === 'false') query.active = false;

    const watches = await PriceWatch.find(query)
      .populate('destination', 'name slug country')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await PriceWatch.countDocuments(query);
    res.json({ watches, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * GET /api/price-watches/:id
 */
const getWatch = async (req, res) => {
  try {
    const watch = await PriceWatch.findById(req.params.id).populate(
      'destination',
      'name slug country'
    );
    if (!watch) return res.status(404).json({ message: 'Watch not found' });
    if (watch.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json({ watch });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/price-watches/:id  — update threshold / active / dates
 */
const updateWatch = async (req, res) => {
  try {
    const watch = await PriceWatch.findById(req.params.id);
    if (!watch) return res.status(404).json({ message: 'Watch not found' });
    if (watch.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.body.threshold != null) {
      const t = Number(req.body.threshold);
      if (!(t >= 1 && t <= 90)) {
        return res.status(400).json({ message: 'threshold must be 1-90' });
      }
      watch.threshold = t;
    }
    if (typeof req.body.active === 'boolean') {
      watch.active = req.body.active;
    }
    if (req.body.checkIn) {
      const d = new Date(req.body.checkIn);
      if (Number.isNaN(d.getTime())) {
        return res.status(400).json({ message: 'checkIn must be a valid date' });
      }
      watch.dates.checkIn = d;
    }
    if (req.body.checkOut !== undefined) {
      if (req.body.checkOut === null || req.body.checkOut === '') {
        watch.dates.checkOut = undefined;
      } else {
        const d = new Date(req.body.checkOut);
        if (Number.isNaN(d.getTime())) {
          return res.status(400).json({ message: 'checkOut must be a valid date' });
        }
        watch.dates.checkOut = d;
      }
    }

    await watch.save();
    res.json({ watch });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * DELETE /api/price-watches/:id
 */
const deleteWatch = async (req, res) => {
  try {
    const watch = await PriceWatch.findById(req.params.id);
    if (!watch) return res.status(404).json({ message: 'Watch not found' });
    if (watch.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    await watch.deleteOne();
    res.json({ message: 'Price watch deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createWatch,
  listMyWatches,
  getWatch,
  updateWatch,
  deleteWatch,
};
