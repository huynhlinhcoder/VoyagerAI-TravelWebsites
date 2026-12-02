const crypto = require('crypto');
const TripMember = require('../models/TripMember');
const { assertTripAccess } = require('../utils/tripAccess');
const { logSecurityEvent, requestMeta, SEVERITY } = require('../utils/securityLogger');

// POST /api/trip-members/invite
const inviteMember = async (req, res) => {
  try {
    const { tripId } = req.body;
    if (!tripId) return res.status(400).json({ message: 'tripId is required' });

    try {
      await assertTripAccess(tripId, req.user, { requireOwner: true });
    } catch (err) {
      if (err.code === 'trip.idor') {
        logSecurityEvent(
          'access.idor_denied',
          { ...requestMeta(req), resource: 'tripMember.invite' },
          SEVERITY.high
        );
      }
      return res.status(err.status || 400).json({ message: err.message });
    }

    const inviteToken = crypto.randomBytes(24).toString('hex');
    await TripMember.create({
      trip: tripId,
      user: req.user.userId, // placeholder, updated on accept
      role: 'member',
      inviteToken,
      status: 'pending',
    });

    const inviteUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/invite/${inviteToken}`;

    res.status(201).json({ inviteUrl, inviteToken });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/trip-members/accept
const acceptInvite = async (req, res) => {
  try {
    const { inviteToken } = req.body;
    if (!inviteToken) return res.status(400).json({ message: 'inviteToken is required' });

    const member = await TripMember.findOne({ inviteToken, status: 'pending' });
    if (!member) return res.status(404).json({ message: 'Invalid or expired invite' });

    member.user = req.user.userId;
    member.status = 'accepted';
    member.inviteToken = undefined;
    await member.save();

    res.json({ message: 'Invite accepted', tripId: member.trip });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Already a member of this trip' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/trip-members/:id/contribution
const updateContribution = async (req, res) => {
  try {
    const { contribution } = req.body;
    const member = await TripMember.findById(req.params.id);
    if (!member) return res.status(404).json({ message: 'Member not found' });
    if (member.user.toString() !== req.user.userId) {
      logSecurityEvent(
        'access.idor_denied',
        { ...requestMeta(req), resource: 'tripMember.contribution' },
        SEVERITY.high
      );
      return res.status(403).json({ message: 'Access denied' });
    }
    member.contribution = contribution || 0;
    await member.save();
    res.json({ member });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/trip-members?tripId=
// IDOR fix: only trip owner / accepted member may list members (+ emails).
const getMembers = async (req, res) => {
  try {
    const { tripId } = req.query;
    if (!tripId) return res.status(400).json({ message: 'tripId is required' });

    try {
      await assertTripAccess(tripId, req.user);
    } catch (err) {
      if (err.code === 'trip.idor') {
        logSecurityEvent(
          'access.idor_denied',
          { ...requestMeta(req), resource: 'tripMember.list' },
          SEVERITY.high
        );
      }
      return res.status(err.status || 400).json({ message: err.message });
    }

    const members = await TripMember.find({ trip: tripId, status: 'accepted' })
      .populate('user', 'name email');

    const groupTotal = members.reduce((sum, m) => sum + (m.contribution || 0), 0);

    res.json({ members, groupTotal });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { inviteMember, acceptInvite, updateContribution, getMembers };
