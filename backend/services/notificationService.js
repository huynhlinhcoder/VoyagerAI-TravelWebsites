const { Resend } = require('resend');
const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Notification service — in-app + email notifications for price drops etc.
 * Email verification uses Resend when RESEND_API_KEY is configured. Keeping
 * the key out of source means local development can still opt into console
 * debug links without sending a real email.
 */

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const normalizeNotificationChannel = (channel = 'in_app') => {
  if (channel === undefined || channel === null) {
    return 'in_app';
  }

  const normalized = String(channel).trim().toLowerCase();
  if (['in_app', 'email', 'both'].includes(normalized)) {
    return normalized;
  }
  throw new Error(`Unsupported notification channel: "${channel}"`);
};

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const buildNotificationEmailHtml = ({
  subject,
  body,
  ctaLabel = 'Xem chi tiết',
  ctaUrl = '',
}) => {
  const safeSubject = escapeHtml(subject || 'Thông báo mới');
  const safeBody = escapeHtml(body || '');
  const safeCtaLabel = escapeHtml(ctaLabel);
  const safeCtaUrl = escapeHtml(ctaUrl);

  return `
    <main style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#171717;background:#f8f6f2;">
      <div style="background:#fff;border:1px solid #f0e7dc;border-radius:18px;padding:28px;box-shadow:0 12px 28px rgba(23,23,23,0.04);">
        <p style="margin:0 0 18px;font-size:11px;letter-spacing:.12em;color:#c85c3b;font-weight:700;">VOYAGERAI / THÔNG BÁO</p>
        <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2;color:#171717;">${safeSubject}</h1>
        <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#4a4a4a;white-space:pre-line;">${safeBody}</p>
        ${ctaUrl ? `<p style="margin:24px 0 0;"><a href="${safeCtaUrl}" style="display:inline-block;background:#171717;color:#fff;padding:13px 18px;text-decoration:none;border-radius:10px;font-weight:700;">${safeCtaLabel}</a></p>` : ''}
      </div>
    </main>
  `.trim();
};

const sendNotification = async ({ userId, type, subject, body, channel = 'in_app', link = '', metadata, userEmail, userName } = {}) => {
  const normalizedChannel = normalizeNotificationChannel(channel);
  const safeUserId = userId ? String(userId) : '';

  const user = safeUserId
    ? await User.findById(safeUserId).select('email name').lean()
    : null;

  const notification = await Notification.create({
    user: safeUserId,
    type,
    channel: normalizedChannel,
    title: subject,
    message: body,
    link,
    metadata,
  });

  const resolvedEmail = userEmail || user?.email;
  const resolvedName = userName || user?.name || 'bạn';

  if ((normalizedChannel === 'email' || normalizedChannel === 'both') && resolvedEmail) {
    if (!resend) {
      console.warn(`[Notification] RESEND_API_KEY missing; not sent to:${resolvedEmail}`);
      return { sent: false, channel: normalizedChannel, provider: 'debug', type, notification };
    }

    const emailHtml = buildNotificationEmailHtml({
      subject,
      body,
      ctaLabel: 'Xem chi tiết',
      ctaUrl: link || process.env.CLIENT_URL || 'http://localhost:5173',
    });

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'VoyagerAI <onboarding@resend.dev>',
      to: [resolvedEmail],
      subject,
      text: `${subject}\n\n${body}${link ? `\n\nXem chi tiết: ${link}` : ''}`,
      html: emailHtml,
    });

    if (error) {
      console.error(`[Notification] Resend rejected email to:${resolvedEmail}`, error.message);
      throw new Error('Unable to send notification email');
    }

    console.log(`[Notification] sent email to:${resolvedEmail} id:${data?.id || 'unknown'} type:${type}`);
    return { sent: true, channel: normalizedChannel, provider: 'resend', type, notification, emailId: data?.id };
  }

  if ((normalizedChannel === 'email' || normalizedChannel === 'both') && !resolvedEmail) {
    console.warn(`[Notification] no recipient email available for user:${safeUserId || 'unknown'} type:${type}`);
  }

  console.log(`[Notification] to:${safeUserId || 'unknown'} type:${type} channel:${normalizedChannel} subject:${subject}`);
  return { sent: true, channel: normalizedChannel, type, notification };
};

const broadcastNotification = async ({ type, subject, body, channel = 'in_app', link = '', metadata } = {}) => {
  const recipients = await User.find({ role: { $nin: ['admin', 'locked'] } })
    .select('_id')
    .lean();

  const results = await Promise.allSettled(
    recipients.map(({ _id: userId }) => sendNotification({
      userId,
      type,
      subject,
      body,
      channel,
      link,
      metadata,
    }))
  );

  const failed = results.filter((result) => result.status === 'rejected');
  if (failed.length > 0) {
    console.error(`[Notification] broadcast failed for ${failed.length} recipient(s)`, failed[0].reason);
  }

  return {
    recipients: recipients.length,
    sent: results.length - failed.length,
    failed: failed.length,
  };
};

const sendEmailVerification = async ({ email, name, token }) => {
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  // Fragments are never included in HTTP requests or Referer headers. The
  // frontend reads it locally, clears it, then sends the token in a POST body.
  const verificationUrl = `${clientUrl}/verify-email#token=${encodeURIComponent(token)}`;

  // Do not log bearer links by default; local-only debugging is explicitly
  // opt-in. This fallback keeps existing local development usable before a
  // Resend key is added.
  if (!resend) {
    console.warn(`[EmailVerification] RESEND_API_KEY missing; not sent to:${email}`);
    if (process.env.NODE_ENV === 'development' && process.env.EMAIL_VERIFICATION_DEBUG === 'true') {
      console.log(`[EmailVerification:debug] ${verificationUrl}`);
    }
    return { sent: false, provider: 'debug' };
  }

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || 'VoyagerAI <onboarding@resend.dev>',
    to: [email],
    subject: 'Xác thực email VoyagerAI',
    text: `Chào ${name}, xác thực email tại: ${verificationUrl}`,
    html: `<main style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#171717"><p style="letter-spacing:.12em;font-size:11px;color:#c85c3b">VOYAGERAI / XÁC THỰC EMAIL</p><h1>Chào ${escapeHtml(name)},</h1><p>Nhấn nút bên dưới để xác thực địa chỉ email của bạn. Liên kết có hiệu lực trong 24 giờ.</p><p style="margin:28px 0"><a href="${verificationUrl}" style="background:#171717;color:#fff;padding:13px 18px;text-decoration:none;font-weight:700">Xác thực email →</a></p><p style="font-size:12px;color:#666">Nếu bạn không tạo tài khoản VoyagerAI, hãy bỏ qua email này.</p></main>`,
  });

  if (error) {
    console.error(`[EmailVerification] Resend rejected email to:${email}`, error.message);
    throw new Error('Unable to send verification email');
  }

  console.log(`[EmailVerification] sent to:${email} id:${data?.id || 'unknown'}`);
  if (process.env.NODE_ENV === 'development' && process.env.EMAIL_VERIFICATION_DEBUG === 'true') {
    console.log(`[EmailVerification:debug] ${verificationUrl}`);
  }
  return { sent: true, provider: 'resend', id: data?.id };
};

module.exports = {
  normalizeNotificationChannel,
  buildNotificationEmailHtml,
  sendNotification,
  broadcastNotification,
  sendEmailVerification,
};
