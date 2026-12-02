const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logSecurityEvent, requestMeta, SEVERITY } = require('../utils/securityLogger');

/**
 * Require a valid Bearer access token and a non-locked user.
 * Role is always read from the database (not the JWT snapshot) so lock / role
 * changes take effect immediately without waiting for token expiry.
 */
const auth = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    if (!userId) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    // Always re-load role from DB — never trust JWT role claim for authorization.
    const user = await User.findById(userId).select('role');
    if (!user) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    if (user.role === 'locked') {
      logSecurityEvent(
        'auth.locked_account_blocked',
        { ...requestMeta(req), userId: user._id.toString() },
        SEVERITY.warn
      );
      return res.status(403).json({ message: 'Account is locked' });
    }

    req.user = {
      userId: user._id.toString(),
      role: user.role,
    };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

module.exports = auth;
