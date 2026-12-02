const { validationResult, body, param, query } = require('express-validator');

/**
 * Middleware to check validation results.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// Auth validations
const registerRules = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('accountType').optional().isIn(['user', 'guide']).withMessage('accountType must be user or guide'),
  body('guideProfile.bio')
    .if(body('accountType').equals('guide'))
    .trim()
    .notEmpty()
    .withMessage('Guide bio is required'),
  body('guideProfile.languages')
    .if(body('accountType').equals('guide'))
    .isArray({ min: 1 })
    .withMessage('At least one guide language is required'),
  body('guideProfile.pricePerDayVnd')
    .if(body('accountType').equals('guide'))
    .isFloat({ min: 0 })
    .withMessage('Guide price per day must be at least 0'),
];

const loginRules = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Trip validations
const createTripRules = [
  body('destinationId').isMongoId().withMessage('Valid destination ID is required'),
  body('budget').isFloat({ min: 0 }).withMessage('Budget must be a positive number'),
  body('numDays').isInt({ min: 1 }).withMessage('numDays must be at least 1'),
];

// Review validations
const createReviewRules = [
  body('targetType').isIn(['place', 'event', 'guide', 'tour']).withMessage('targetType must be place, event, guide, or tour'),
  body('targetId').isMongoId().withMessage('Valid target ID is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'),
];

// Param validations
const mongoIdParam = [
  param('id').isMongoId().withMessage('Invalid ID format'),
];

// ---------------------------------------------------------------------------
// Shared query validations
// ---------------------------------------------------------------------------

// Pagination — applied to every admin list endpoint. Validation only (no
// sanitizer): Express 5 exposes req.query as a read-only getter, so a .toInt()
// sanitizer would not persist. Controllers already coerce with Number(page).
const paginationRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be 1-100'),
];

// [lng, lat] coordinate pair validator reused by destination/place rules.
const coordinatePairRule = (field) =>
  body(field)
    .optional()
    .isArray({ min: 2, max: 2 })
    .withMessage(`${field} must be [lng, lat]`)
    .bail()
    .custom((coords) => {
      const [lng, lat] = coords;
      if (typeof lng !== 'number' || typeof lat !== 'number' || Number.isNaN(lng) || Number.isNaN(lat)) {
        throw new Error(`${field} must contain two numbers`);
      }
      if (lng < -180 || lng > 180) throw new Error('Longitude must be between -180 and 180');
      if (lat < -90 || lat > 90) throw new Error('Latitude must be between -90 and 90');
      return true;
    });

// ---------------------------------------------------------------------------
// Admin: Destination
// ---------------------------------------------------------------------------
const slugRule = (optional) => {
  const rule = body('slug');
  if (optional) rule.optional();
  return rule
    .trim()
    .notEmpty()
    .withMessage('slug is required')
    .bail()
    .matches(/^[a-z0-9-]+$/)
    .withMessage('slug may only contain lowercase letters, numbers, and hyphens');
};

const destinationCreateRules = [
  body('name').trim().notEmpty().withMessage('name is required'),
  slugRule(false),
  body('country').trim().notEmpty().withMessage('country is required'),
  body('region').optional().trim(),
  body('timezone').optional().trim(),
  coordinatePairRule('center.coordinates'),
];

const destinationUpdateRules = [
  body('name').optional().trim().notEmpty().withMessage('name cannot be empty'),
  slugRule(true),
  body('country').optional().trim().notEmpty().withMessage('country cannot be empty'),
  body('region').optional().trim(),
  body('timezone').optional().trim(),
  coordinatePairRule('center.coordinates'),
];

// ---------------------------------------------------------------------------
// Admin: Place
// ---------------------------------------------------------------------------
const placeCreateRules = [
  body('name').trim().notEmpty().withMessage('name is required'),
  body('destination').isMongoId().withMessage('Valid destination ID is required'),
  coordinatePairRule('location.coordinates'),
  body('priceLevel').optional().isInt({ min: 0, max: 4 }).withMessage('priceLevel must be 0-4'),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('rating must be 0-5'),
  body('priceOverride').optional().isFloat({ min: 0 }).withMessage('priceOverride must be >= 0'),
];

const placeUpdateRules = [
  body('name').optional().trim().notEmpty().withMessage('name cannot be empty'),
  body('destination').optional().isMongoId().withMessage('Valid destination ID is required'),
  coordinatePairRule('location.coordinates'),
  body('priceLevel').optional().isInt({ min: 0, max: 4 }).withMessage('priceLevel must be 0-4'),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('rating must be 0-5'),
  body('priceOverride').optional().isFloat({ min: 0 }).withMessage('priceOverride must be >= 0'),
];

// ---------------------------------------------------------------------------
// Admin: Event
// ---------------------------------------------------------------------------
const eventCreateRules = [
  body('title').trim().notEmpty().withMessage('title is required'),
  body('destination').optional({ nullable: true }).isMongoId().withMessage('Valid destination ID is required'),
  body('date').isISO8601().withMessage('date must be a valid date').toDate(),
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('endDate must be a valid date')
    .toDate()
    .custom((endDate, { req }) => {
      if (req.body.date && endDate < new Date(req.body.date)) {
        throw new Error('endDate must be on or after date');
      }
      return true;
    }),
  body('price').optional().isFloat({ min: 0 }).withMessage('price must be >= 0'),
];

const eventUpdateRules = [
  body('title').optional().trim().notEmpty().withMessage('title cannot be empty'),
  body('destination').optional({ nullable: true }).isMongoId().withMessage('Valid destination ID is required'),
  body('date').optional().isISO8601().withMessage('date must be a valid date').toDate(),
  body('endDate').optional().isISO8601().withMessage('endDate must be a valid date').toDate(),
  body('price').optional().isFloat({ min: 0 }).withMessage('price must be >= 0'),
];

// ---------------------------------------------------------------------------
// Admin: User + Transaction listings
// ---------------------------------------------------------------------------
const userListRules = [
  query('role')
    .optional()
    .isIn(['user', 'guide', 'admin', 'locked'])
    .withMessage('role must be user, guide, admin, or locked'),
  ...paginationRules,
];

const transactionListRules = [
  query('status')
    .optional()
    .isIn(['pending', 'completed', 'failed', 'expired', 'refunded'])
    .withMessage('Invalid transaction status'),
  query('type').optional().isIn(['subscription', 'tour']).withMessage('type must be subscription or tour'),
  ...paginationRules,
];

// ---------------------------------------------------------------------------
// Admin: Guide application review
// ---------------------------------------------------------------------------
const guideRejectRules = [
  body('reason').trim().notEmpty().withMessage('rejection reason is required'),
];

// ---------------------------------------------------------------------------
// Admin: Tour moderation + reports
// ---------------------------------------------------------------------------
const adminTourListRules = [
  query('status').optional().isIn(['draft', 'published']).withMessage('status must be draft or published'),
  query('guide').optional().isMongoId().withMessage('guide must be a valid ID'),
  query('destination').optional().trim(),
  ...paginationRules,
];

const moderationReasonRules = [
  body('reason').trim().notEmpty().withMessage('reason is required'),
];

const tourReportListRules = [
  query('status')
    .optional()
    .isIn(['open', 'resolved', 'dismissed'])
    .withMessage('status must be open, resolved, or dismissed'),
  ...paginationRules,
];

const resolveTourReportRules = [
  body('action').isIn(['dismiss', 'unpublish']).withMessage('action must be dismiss or unpublish'),
  body('resolution').optional().trim(),
];

// ---------------------------------------------------------------------------
// User: report a tour
// ---------------------------------------------------------------------------
const createTourReportRules = [
  body('reason')
    .isIn(['misleading', 'fake', 'inappropriate', 'safety', 'other'])
    .withMessage('reason must be misleading, fake, inappropriate, safety, or other'),
  body('detail').optional().trim().isLength({ max: 2000 }).withMessage('detail must be at most 2000 characters'),
];

// ---------------------------------------------------------------------------
// Tour registration
// ---------------------------------------------------------------------------
const registerTourRules = [
  body('tourId').isMongoId().withMessage('Valid tourId is required'),
  body('scheduledDateId').isMongoId().withMessage('Valid scheduledDateId is required'),
  body('numSeats').optional().isInt({ min: 1 }).withMessage('numSeats must be a positive integer'),
  body('gateway').optional().isIn(['vnpay', 'momo']).withMessage('gateway must be vnpay or momo'),
];

const cancelRegistrationRules = [
  body('reason').optional().trim().isLength({ max: 500 }).withMessage('reason must be at most 500 characters'),
];

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------
const createPaymentRules = [
  body('plan').isIn(['basic', 'premium', 'pro']).withMessage('plan must be basic, premium, or pro'),
  body('gateway').optional().isIn(['vnpay', 'momo']).withMessage('gateway must be vnpay or momo'),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  createTripRules,
  createReviewRules,
  mongoIdParam,
  // shared
  paginationRules,
  // admin: destinations
  destinationCreateRules,
  destinationUpdateRules,
  // admin: places
  placeCreateRules,
  placeUpdateRules,
  // admin: events
  eventCreateRules,
  eventUpdateRules,
  // admin: users + transactions
  userListRules,
  transactionListRules,
  // admin: guides
  guideRejectRules,
  // admin: tours + reports
  adminTourListRules,
  moderationReasonRules,
  tourReportListRules,
  resolveTourReportRules,
  // user tour report
  createTourReportRules,
  // tour registration
  registerTourRules,
  cancelRegistrationRules,
  // payments
  createPaymentRules,
};
