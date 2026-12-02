const GuideProfile = require('../../models/GuideProfile');
const User = require('../../models/User');
const { sendNotification } = require('../../services/notificationService');
const { unpublishAllToursOfGuide } = require('../../services/tourLifecycle');

/**
 * GET /api/admin/guides
 * List guide applications. Default: pending only. ?status=all|pending|approved|rejected
 */
const listGuideApplications = async (req, res) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;
    const query = {};
    if (status !== 'all') query.status = status;

    const [profiles, total] = await Promise.all([
      GuideProfile.find(query)
        .populate('user', 'name email avatarUrl role')
        .populate('destinations', 'name slug')
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit)),
      GuideProfile.countDocuments(query),
    ]);

    res.json({
      applications: profiles,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/admin/guides/:id/approve  (T45)
 * Sets GuideProfile.status='approved' AND User.role='guide'.
 */
const approveGuide = async (req, res) => {
  try {
    const profile = await GuideProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Application not found' });

    if (profile.status === 'approved') {
      return res.status(400).json({ message: 'Already approved' });
    }

    const user = await User.findById(profile.user);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'locked') {
      return res.status(400).json({ message: 'Cannot approve a locked user' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Admin accounts cannot become guides' });
    }

    profile.status = 'approved';
    profile.rejectionReason = '';
    profile.approvedAt = new Date();
    profile.approvedBy = req.user.userId;
    await profile.save();

    // Role flip ONLY happens here — never client-settable (T44/T45).
    user.role = 'guide';
    await user.save();

    const populated = await GuideProfile.findById(profile._id)
      .populate('user', 'name email avatarUrl role')
      .populate('destinations', 'name slug');

    await sendNotification({
      userId: user._id,
      type: 'system',
      subject: 'Đơn hướng dẫn viên đã được phê duyệt',
      body: 'Chúc mừng! Đơn đăng ký làm hướng dẫn viên của bạn đã được phê duyệt. Bạn có thể quản lý hồ sơ và nhận booking ngay bây giờ.',
      channel: 'both',
      link: '/guide/dashboard',
      metadata: { category: 'guide_approval', profileId: profile._id.toString() },
    });

    res.json({
      profile: populated,
      message: 'Guide application approved',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * PUT /api/admin/guides/:id/reject  (T45)
 * - pending application  -> rejected (role stays 'user').
 * - approved guide       -> revoked: role back to 'user' and their published
 *                           tours are unpublished so the marketplace never shows
 *                           tours from someone who is no longer a guide.
 * Either way the person can re-apply via POST /api/guides/apply.
 */
const rejectGuide = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ message: 'rejection reason is required' });
    }

    const profile = await GuideProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Application not found' });

    const wasApproved = profile.status === 'approved';
    if (wasApproved) {
      const user = await User.findById(profile.user);
      if (user && user.role === 'guide') {
        user.role = 'user';
        await user.save();
      }
      await unpublishAllToursOfGuide(profile.user);
    }

    profile.status = 'rejected';
    profile.rejectionReason = String(reason).trim();
    profile.approvedAt = undefined;
    profile.approvedBy = undefined;
    await profile.save();

    const populated = await GuideProfile.findById(profile._id).populate(
      'user',
      'name email avatarUrl role'
    );

    await sendNotification({
      userId: profile.user,
      type: 'system',
      subject: wasApproved ? 'Quyền hướng dẫn viên đã bị thu hồi' : 'Đơn hướng dẫn viên cần chỉnh sửa',
      body: wasApproved
        ? `Quyền hướng dẫn viên của bạn đã bị thu hồi. Lý do: ${String(reason).trim()}. Các tour đang mở bán đã được chuyển về nháp. Bạn có thể cập nhật hồ sơ và gửi lại.`
        : `Đơn đăng ký của bạn chưa được duyệt. Lý do: ${String(reason).trim()}. Vui lòng cập nhật hồ sơ và gửi lại để được xem xét.`,
      channel: 'both',
      link: '/guide/apply',
      metadata: { category: wasApproved ? 'guide_revoked' : 'guide_rejection', profileId: profile._id.toString(), reason: String(reason).trim() },
    });

    res.json({
      profile: populated,
      message: wasApproved ? 'Guide role revoked' : 'Guide application rejected',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { listGuideApplications, approveGuide, rejectGuide };
