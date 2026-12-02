/**
 * Role gate middleware.
 * Supports both:
 *   requireRole('admin')
 *   requireRole('guide', 'admin')
 *   requireRole(['guide', 'admin'])   // array form (plan T5)
 *
 * Locked accounts are always denied (defense in depth — auth middleware already
 * blocks them, but role checks must not treat 'locked' as a valid role).
 */
const requireRole = (...rolesOrArrays) => {
  const allowed = rolesOrArrays.flat().filter(Boolean);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (req.user.role === 'locked') {
      return res.status(403).json({ message: 'Account is locked' });
    }
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
};

module.exports = requireRole;
