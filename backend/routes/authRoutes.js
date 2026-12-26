const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const User = require('../models/User');
const Session = require('../models/Session');
const auth = require('../middleware/authMiddleware');

const ACCESS_TOKEN_COOKIE = 'accessToken';
const REFRESH_TOKEN_COOKIE = 'refreshToken';

const isProduction = process.env.NODE_ENV === 'production';

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  path: '/'
};

const accessCookieOptions = {
  ...cookieOptions,
  maxAge: 15 * 60 * 1000
};

const refreshCookieOptions = {
  ...cookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000
};

function hashToken(token) {
  return crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
}

function createAccessToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    {
      id: user._id,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

function setAuthCookies(res, user, refreshToken) {
  const accessToken = createAccessToken(user);

  res.cookie(
    ACCESS_TOKEN_COOKIE,
    accessToken,
    accessCookieOptions
  );

  res.cookie(
    REFRESH_TOKEN_COOKIE,
    refreshToken,
    refreshCookieOptions
  );
}

function clearAuthCookies(res) {
  res.clearCookie(ACCESS_TOKEN_COOKIE, cookieOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE, cookieOptions);
}

async function createSession(user) {
  const refreshToken = crypto.randomBytes(64).toString('hex');

  await Session.create({
    user: user._id,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  });

  return refreshToken;
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email and password are required'
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: 'User already exists'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'user'
    });

    return res.status(201).json({
      message: 'Registration successful',
      user: publicUser(user)
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: 'Email already exists'
      });
    }

    console.error('Registration error:', err);

    return res.status(500).json({
      message: 'Registration failed'
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    const refreshToken = await createSession(user);

    setAuthCookies(res, user, refreshToken);

    return res.json({
      message: 'Login successful',
      user: publicUser(user)
    });
  } catch (err) {
    console.error('Login error:', err);

    return res.status(500).json({
      message: 'Login failed'
    });
  }
});

// Refresh access token and rotate refresh token
router.post('/refresh', async (req, res) => {
  try {
    const oldRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

    if (!oldRefreshToken) {
      clearAuthCookies(res);

      return res.status(401).json({
        message: 'Refresh token required'
      });
    }

    const oldHash = hashToken(oldRefreshToken);

    const session = await Session.findOne({
      refreshTokenHash: oldHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    });

    if (!session) {
      clearAuthCookies(res);

      return res.status(401).json({
        message: 'Invalid or expired session'
      });
    }

    const user = await User.findById(session.user);

    if (!user) {
      await Session.updateOne(
        { _id: session._id },
        { $set: { revokedAt: new Date() } }
      );

      clearAuthCookies(res);

      return res.status(401).json({
        message: 'User not found'
      });
    }

    const newRefreshToken = crypto.randomBytes(64).toString('hex');
    const newHash = hashToken(newRefreshToken);

    // Atomically rotate the old session.
    const updatedSession = await Session.findOneAndUpdate(
      {
        _id: session._id,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
      },
      {
        $set: {
          revokedAt: new Date(),
          replacedByTokenHash: newHash
        }
      },
      { returnDocument: 'after' }
    );

    if (!updatedSession) {
      clearAuthCookies(res);

      return res.status(401).json({
        message: 'Session already used'
      });
    }

    await Session.create({
      user: user._id,
      refreshTokenHash: newHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    setAuthCookies(res, user, newRefreshToken);

    return res.json({
      message: 'Session refreshed',
      user: publicUser(user)
    });
  } catch (err) {
    console.error('Refresh error:', err);

    clearAuthCookies(res);

    return res.status(500).json({
      message: 'Session refresh failed'
    });
  }
});

// Current logged-in user
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    return res.json({
      user: publicUser(user)
    });
  } catch (err) {
    console.error('Current user error:', err);

    return res.status(500).json({
      message: 'Could not get current user'
    });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

    if (refreshToken) {
      await Session.updateOne(
        {
          refreshTokenHash: hashToken(refreshToken),
          revokedAt: null
        },
        {
          $set: { revokedAt: new Date() }
        }
      );
    }

    clearAuthCookies(res);

    return res.json({
      message: 'Logout successful'
    });
  } catch (err) {
    console.error('Logout error:', err);

    clearAuthCookies(res);

    return res.status(500).json({
      message: 'Logout failed'
    });
  }
});

module.exports = router;
