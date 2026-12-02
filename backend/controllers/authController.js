const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const User = require('../models/User');
const GuideProfile = require('../models/GuideProfile');
const { logSecurityEvent, requestMeta, SEVERITY } = require('../utils/securityLogger');
const { sendEmailVerification } = require('../services/notificationService');

const SALT_ROUNDS = 10;
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';
const EMAIL_VERIFICATION_EXPIRY_MS = 24 * 60 * 60 * 1000;

const hashVerificationToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const issueEmailVerification = async (user) => {
  const token = crypto.randomBytes(32).toString('hex');
  user.emailVerificationTokenHash = hashVerificationToken(token);
  user.emailVerificationExpiresAt = new Date(Date.now() + EMAIL_VERIFICATION_EXPIRY_MS);
  await user.save();
  return sendEmailVerification({ email: user.email, name: user.name, token });
};

const userResponse = (user) => ({
  _id: user._id,
  email: user.email,
  name: user.name,
  role: user.role,
  avatarUrl: user.avatarUrl,
  emailVerified: user.emailVerified,
});

const generateAccessToken = (user) =>
  jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY,
  });

const generateRefreshToken = (user) =>
  jwt.sign({ userId: user._id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRY,
  });

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { email, password, name, accountType = 'user', guideProfile } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ email, password: hashed, name });

    // A guide account is still created as a normal user. Its separate profile
    // goes to the approval queue; only an administrator's approval grants the
    // actual `guide` role.
    if (accountType === 'guide') {
      await GuideProfile.create({
        user: user._id,
        bio: String(guideProfile.bio).trim(),
        languages: guideProfile.languages.map((language) => String(language).trim()).filter(Boolean),
        pricePerDayVnd: Number(guideProfile.pricePerDayVnd),
        status: 'pending',
      });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    user.refreshTokens = [refreshToken];
    await user.save();
    await issueEmailVerification(user);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      accessToken,
      user: userResponse(user),
      message: accountType === 'guide'
        ? 'Guide application submitted. Awaiting admin approval.'
        : 'Account created successfully.',
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email already in use' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password, rememberMe = true } = req.body;

    const user = await User.findOne({ email }).select('+password +refreshTokens');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      logSecurityEvent(
        'auth.login_failed',
        { ...requestMeta(req), email },
        SEVERITY.info
      );
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.role === 'locked') {
      logSecurityEvent(
        'auth.login_locked',
        { ...requestMeta(req), userId: user._id.toString(), email },
        SEVERITY.warn
      );
      return res.status(403).json({ message: 'Account is locked' });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    user.refreshTokens.push(refreshToken);
    // Keep only last 5 refresh tokens
    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      ...(rememberMe ? { maxAge: 7 * 24 * 60 * 60 * 1000 } : {}),
    });

    res.json({
      accessToken,
      user: userResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/refresh
const refresh = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      return res.status(401).json({ message: 'No refresh token' });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const user = await User.findById(payload.userId).select('+refreshTokens');
    if (!user || !user.refreshTokens.includes(token)) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    if (user.role === 'locked') {
      // Fully revoke sessions — locked accounts must not refresh tokens.
      user.refreshTokens = [];
      await user.save();
      res.clearCookie('refreshToken');
      logSecurityEvent(
        'auth.refresh_locked',
        { ...requestMeta(req), userId: user._id.toString() },
        SEVERITY.warn
      );
      return res.status(403).json({ message: 'Account is locked' });
    }

    // Rotate: remove old, issue new
    user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
    const newRefresh = generateRefreshToken(user);
    user.refreshTokens.push(newRefresh);
    await user.save();

    const accessToken = generateAccessToken(user);

    res.cookie('refreshToken', newRefresh, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      const payload = jwt.decode(token);
      if (payload?.userId) {
        await User.findByIdAndUpdate(payload.userId, {
          $pull: { refreshTokens: token },
        });
      }
    }

    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user: userResponse(user) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/verify-email { token: <raw_token> }
// Keep the secret out of URLs because URLs are routinely logged.
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token || typeof token !== 'string' || token.length !== 64) {
      return res.status(400).json({ message: 'Invalid or expired verification link' });
    }

    const user = await User.findOne({
      emailVerificationTokenHash: hashVerificationToken(token),
      emailVerificationExpiresAt: { $gt: new Date() },
    }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification link' });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully', user: userResponse(user) });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/resend-verification
const resendVerification = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('+emailVerificationTokenHash +emailVerificationExpiresAt');
    if (!user) return res.status(401).json({ message: 'Invalid or expired token' });

    if (user.emailVerified) {
      return res.status(400).json({ message: 'Email is already verified' });
    }

    await issueEmailVerification(user);
    res.json({ message: 'Verification email sent' });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { register, login, refresh, logout, getMe, verifyEmail, resendVerification };
