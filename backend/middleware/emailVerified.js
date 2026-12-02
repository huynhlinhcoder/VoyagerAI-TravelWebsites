const User = require('../models/User');

/**
 * Blocks state-changing, account-backed actions until the owner confirms the
 * email address. Authentication must run before this middleware.
 */
const requireVerifiedEmail = async (req, res, next) => {
  try {
    const user = await User.findById(req.user?.userId).select('emailVerified');
    if (!user) return res.status(401).json({ message: 'Invalid or expired token' });

    if (!user.emailVerified) {
      return res.status(403).json({
        code: 'email_verification_required',
        message: 'Please verify your email before continuing',
      });
    }

    next();
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = requireVerifiedEmail;
