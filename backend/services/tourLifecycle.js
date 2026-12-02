const GuideTour = require('../models/GuideTour');
const TourRegistration = require('../models/TourRegistration');
const TourReport = require('../models/TourReport');
const { deleteAsset } = require('./mediaService');

/**
 * Tour lifecycle rules shared by the guide workspace (/api/tours) and admin
 * moderation (/api/admin/tours). One rule set, two entry points.
 *
 * Publishing: the guide publishes their own tour — there is no pre-approval.
 * Moderation: an admin can take a tour off sale and put it on hold; while on
 * hold the guide cannot republish it until an admin releases the hold.
 */
const ACTIVE_REGISTRATION_STATUSES = ['pending_payment', 'confirmed'];

const countActiveRegistrations = (tourId) =>
  TourRegistration.countDocuments({
    tour: tourId,
    status: { $in: ACTIVE_REGISTRATION_STATUSES },
  });

const isOnModerationHold = (tour) => Boolean(tour?.moderationHold?.active);

/** Admin: take a tour off sale and lock it against republishing. */
const placeModerationHold = async (tour, { adminId, reason }) => {
  tour.status = 'draft';
  tour.moderationHold = {
    active: true,
    reason: reason || '',
    at: new Date(),
    by: adminId,
  };
  await tour.save();
};

/** Admin: lift the lock. The tour stays in draft; the guide decides when to republish. */
const releaseModerationHold = async (tour) => {
  tour.moderationHold = { active: false, reason: '' };
  await tour.save();
};

/**
 * Delete a tour. Guides and admins follow the same rule: a tour that still has
 * customers holding seats or payments cannot be deleted — unpublish it instead.
 */
const destroyTour = async (tour) => {
  const active = await countActiveRegistrations(tour._id);
  if (active > 0) {
    const err = new Error('Cannot delete a tour with active registrations. Unpublish instead.');
    err.status = 400;
    throw err;
  }

  const withAsset = await GuideTour.findById(tour._id).select('+coverPhotoPublicId');
  if (withAsset?.coverPhotoPublicId) {
    deleteAsset(withAsset.coverPhotoPublicId).catch(() => {});
  }
  await TourReport.deleteMany({ tour: tour._id });
  await GuideTour.deleteOne({ _id: tour._id });
};

/** Unpublish every published tour of a guide (used when the guide role is revoked). */
const unpublishAllToursOfGuide = (guideUserId) =>
  GuideTour.updateMany({ guide: guideUserId, status: 'published' }, { $set: { status: 'draft' } });

module.exports = {
  ACTIVE_REGISTRATION_STATUSES,
  countActiveRegistrations,
  isOnModerationHold,
  placeModerationHold,
  releaseModerationHold,
  destroyTour,
  unpublishAllToursOfGuide,
};
