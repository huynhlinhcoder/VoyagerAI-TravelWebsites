const User = require('../models/User');
const Trip = require('../models/Trip');
const TripMember = require('../models/TripMember');
const Expense = require('../models/Expense');
const PriceWatch = require('../models/PriceWatch');
const Notification = require('../models/Notification');
const GuideProfile = require('../models/GuideProfile');
const GuideTour = require('../models/GuideTour');
const GuideBooking = require('../models/GuideBooking');
const GuideMessage = require('../models/GuideMessage');
const TourRegistration = require('../models/TourRegistration');
const Review = require('../models/Review');
const { destroyTour, ACTIVE_REGISTRATION_STATUSES } = require('./tourLifecycle');
const { deleteAsset } = require('./mediaService');

/**
 * Account deletion policy (admin: DELETE /api/admin/users/:id).
 *
 * BLOCKED while the account still owes something to someone else:
 *   - a guide booking that is pending/accepted (as traveller or as guide)
 *   - tour seats held or paid (as traveller, or on the guide's own tours)
 * Those must be cancelled/settled first — or lock the account instead.
 *
 * REMOVED with the account:
 *   - trips it owns, with their members, expenses and guide Q&A
 *   - its memberships in other people's trips
 *   - price watches, notifications, guide messages
 *   - reviews it wrote (rating aggregates are recomputed)
 *   - guide profile and guide tours (+ reviews/reports about them)
 *   - avatar image
 *
 * KEPT for accounting/audit: transactions, tour registrations, guide bookings
 * history, expenses it logged in other people's trips, tour reports it filed.
 */
const findOpenObligations = async (userId) => {
  const [guideBookings, seatsAsTraveller, seatsOnOwnTours] = await Promise.all([
    GuideBooking.countDocuments({
      $or: [{ user: userId }, { guide: userId }],
      status: { $in: ['pending', 'accepted'] },
    }),
    TourRegistration.countDocuments({ user: userId, status: { $in: ACTIVE_REGISTRATION_STATUSES } }),
    TourRegistration.countDocuments({ guide: userId, status: { $in: ACTIVE_REGISTRATION_STATUSES } }),
  ]);
  return {
    guideBookings,
    seatsAsTraveller,
    seatsOnOwnTours,
    total: guideBookings + seatsAsTraveller + seatsOnOwnTours,
  };
};

const deleteAccount = async (userId) => {
  const obligations = await findOpenObligations(userId);
  if (obligations.total > 0) {
    const parts = [];
    if (obligations.guideBookings) parts.push(`${obligations.guideBookings} booking hướng dẫn viên đang mở`);
    if (obligations.seatsAsTraveller) parts.push(`${obligations.seatsAsTraveller} đăng ký tour đang giữ chỗ/đã thanh toán`);
    if (obligations.seatsOnOwnTours) parts.push(`${obligations.seatsOnOwnTours} đăng ký của khách trên tour của người này`);
    const err = new Error(
      `Không thể xóa tài khoản còn nghĩa vụ chưa xử lý: ${parts.join(', ')}. ` +
        'Hãy hủy/hoàn tất các mục này trước, hoặc khóa tài khoản thay vì xóa.'
    );
    err.status = 409;
    err.obligations = obligations;
    throw err;
  }

  const user = await User.findById(userId).select('+avatarPublicId');
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  // Trips the user owns, and everything hanging off them.
  const tripIds = await Trip.find({ user: userId }).distinct('_id');
  if (tripIds.length) {
    await Promise.all([
      Expense.deleteMany({ trip: { $in: tripIds } }),
      TripMember.deleteMany({ trip: { $in: tripIds } }),
      GuideMessage.deleteMany({ trip: { $in: tripIds } }),
    ]);
    await Trip.deleteMany({ _id: { $in: tripIds } });
  }

  await Promise.all([
    TripMember.deleteMany({ user: userId }),
    PriceWatch.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
    GuideMessage.deleteMany({ $or: [{ fromUser: userId }, { toGuide: userId }] }),
  ]);

  // Guide side: tours (no active seats — checked above) and the profile.
  const profile = await GuideProfile.findOne({ user: userId });
  const tours = await GuideTour.find({ guide: userId });
  for (const tour of tours) {
    await destroyTour(tour);
  }
  await Review.deleteMany({
    $or: [
      { targetType: 'tour', targetId: { $in: tours.map((t) => t._id) } },
      { targetType: 'guide', targetId: userId },
      ...(profile ? [{ targetType: 'guide', targetId: profile._id }] : []),
    ],
  });
  if (profile) await profile.deleteOne();

  // Reviews the user wrote — remove, then recompute the ratings they fed into.
  const { refreshRatingAggregates } = require('../controllers/reviewController');
  const written = await Review.find({ user: userId }).select('targetType targetId').lean();
  await Review.deleteMany({ user: userId });
  const targets = new Map(written.map((r) => [`${r.targetType}:${r.targetId}`, r]));
  for (const { targetType, targetId } of targets.values()) {
    await refreshRatingAggregates({ targetType, targetId }).catch(() => {});
  }

  if (user.avatarPublicId) deleteAsset(user.avatarPublicId).catch(() => {});
  await user.deleteOne();
};

module.exports = { deleteAccount, findOpenObligations };
