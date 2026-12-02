const User = require('../../models/User');
const Transaction = require('../../models/Transaction');
const Trip = require('../../models/Trip');

// GET /api/admin/users
const listUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, role } = req.query;
    const query = {};
    if (role) query.role = role;

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await User.countDocuments(query);
    res.json({ users, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/users/:id/lock
const lockUser = async (req, res) => {
  try {
    // Prevent self-lock lockout of the only admin session mid-request is fine,
    // but never allow locking yourself out accidentally.
    if (req.params.id === req.user.userId) {
      return res.status(400).json({ message: 'Cannot lock your own account' });
    }

    const existing = await User.findById(req.params.id).select('+previousRole +refreshTokens');
    if (!existing) return res.status(404).json({ message: 'User not found' });
    if (existing.role === 'locked') {
      return res.json({ user: existing, message: 'User already locked' });
    }

    // Remember prior role (guide/admin) so unlock does not silently demote.
    // Revoke ALL refresh sessions immediately; access tokens die on next auth DB check.
    const previousRole = ['user', 'guide', 'admin'].includes(existing.role)
      ? existing.role
      : 'user';
    existing.previousRole = previousRole;
    existing.role = 'locked';
    existing.refreshTokens = [];
    await existing.save();

    const { logSecurityEvent, requestMeta, SEVERITY } = require('../../utils/securityLogger');
    logSecurityEvent(
      'admin.user_locked',
      {
        ...requestMeta(req),
        targetUserId: existing._id.toString(),
        previousRole,
      },
      SEVERITY.warn
    );

    // Do not return select:false fields (refreshTokens / previousRole) to clients.
    res.json({
      user: {
        _id: existing._id,
        email: existing.email,
        name: existing.name,
        role: existing.role,
        avatarUrl: existing.avatarUrl,
      },
      message: 'User locked',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/users/:id/unlock
const unlockUser = async (req, res) => {
  try {
    const existing = await User.findById(req.params.id).select('+previousRole');
    if (!existing) return res.status(404).json({ message: 'User not found' });

    const restored =
      existing.previousRole && ['user', 'guide', 'admin'].includes(existing.previousRole)
        ? existing.previousRole
        : 'user';

    existing.role = restored;
    existing.previousRole = undefined;
    await existing.save();

    const { logSecurityEvent, requestMeta, SEVERITY } = require('../../utils/securityLogger');
    logSecurityEvent(
      'admin.user_unlocked',
      {
        ...requestMeta(req),
        targetUserId: existing._id.toString(),
        restoredRole: restored,
      },
      SEVERITY.info
    );

    // Never expose select:false fields (previousRole) to clients.
    res.json({
      user: {
        _id: existing._id,
        email: existing.email,
        name: existing.name,
        role: existing.role,
        avatarUrl: existing.avatarUrl,
      },
      message: 'User unlocked',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/users/:id
// Full policy (what blocks deletion, what is removed, what is kept for
// accounting) lives in services/accountDeletion.js.
const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user.userId) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const existing = await User.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'User not found' });
    if (existing.role === 'admin') {
      return res.status(400).json({ message: 'Admin accounts cannot be deleted here' });
    }

    const { deleteAccount } = require('../../services/accountDeletion');
    try {
      await deleteAccount(existing._id);
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ message: err.message, obligations: err.obligations });
      }
      throw err;
    }

    const { logSecurityEvent, requestMeta, SEVERITY } = require('../../utils/securityLogger');
    logSecurityEvent(
      'admin.user_deleted',
      { ...requestMeta(req), targetUserId: existing._id.toString() },
      SEVERITY.warn
    );

    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/dashboard
const dashboard = async (req, res) => {
  try {
    const GuideProfile = require('../../models/GuideProfile');
    const GuideTour = require('../../models/GuideTour');
    const TourRegistration = require('../../models/TourRegistration');

    const [
      userCount,
      tripCount,
      transactionCount,
      revenue,
      guidePending,
      guideApproved,
      tourPublished,
      tourRegsConfirmed,
    ] = await Promise.all([
      User.countDocuments(),
      Trip.countDocuments(),
      Transaction.countDocuments(),
      Transaction.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      GuideProfile.countDocuments({ status: 'pending' }),
      GuideProfile.countDocuments({ status: 'approved' }),
      GuideTour.countDocuments({ status: 'published' }),
      TourRegistration.countDocuments({ status: 'confirmed' }),
    ]);

    res.json({
      stats: {
        users: userCount,
        trips: tripCount,
        transactions: transactionCount,
        revenue: revenue[0]?.total || 0,
        guidesPending: guidePending,
        guidesApproved: guideApproved,
        toursPublished: tourPublished,
        tourRegistrationsConfirmed: tourRegsConfirmed,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/transactions
const listTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const query = {};
    if (status) query.status = status;

    const transactions = await Transaction.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Transaction.countDocuments(query);
    res.json({ transactions, total, page: Number(page) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Note: there is intentionally no "change role" endpoint. The guide role is
// granted/revoked only through /api/admin/guides; the admin role is never
// granted through the API.

module.exports = { listUsers, lockUser, unlockUser, deleteUser, dashboard, listTransactions };
