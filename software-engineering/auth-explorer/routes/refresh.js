// ============================================================
// routes/refresh.js — Refresh Token / Token Rotation demo
// ============================================================
// The Problem with JWTs:
//   JWTs are stateless — you can't invalidate them once issued.
//   If you make them long-lived (24h), a stolen token is dangerous.
//   If you make them short-lived (5min), users must re-login constantly.
//
// The Solution — Refresh Token Pattern:
//   1. Login → get TWO tokens:
//      - Access Token: short-lived JWT (30 seconds in this demo!)
//      - Refresh Token: long-lived opaque token (7 days)
//   2. Use the access token for API calls
//   3. When the access token expires, use the refresh token to get a new one
//   4. Refresh tokens are stored in the database (unlike access tokens)
//      so they CAN be revoked
//
// Token Rotation (security enhancement):
//   When you use a refresh token, the server issues a NEW refresh token
//   and invalidates the old one. If an attacker steals an old refresh token,
//   using it will trigger a security alert (double-use detection).
//
// NOTE: Access tokens expire in 30 SECONDS in this demo so you can
//       watch them expire in real time!
// ============================================================

const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { USERS, refreshTokens } = require('../data/store');

const JWT_SECRET         = process.env.JWT_SECRET || 'auth-explorer-jwt-secret-dev';
const ACCESS_TOKEN_TTL   = 30;              // 30 seconds — short for demo!
const REFRESH_TOKEN_TTL  = 7 * 24 * 60 * 60; // 7 days in seconds

// -----------------------------------------------
// GET /refresh — Render the refresh token demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('refresh', { title: 'Refresh Tokens', active: 'refresh' });
});

// -----------------------------------------------
// POST /refresh/api/login
// Issue both an access token and a refresh token
// -----------------------------------------------
router.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  const user = USERS[username];
  if (!user || user.password !== password) {
    return res.status(401).json({
      ok:    false,
      error: 'Invalid credentials',
      hint:  'Try alice:password123 or bob:letmein',
    });
  }

  // Issue a SHORT-LIVED access token (30 seconds for demo visibility)
  const accessToken = jwt.sign(
    { sub: username, name: user.name, role: user.role, type: 'access' },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );

  // Issue a LONG-LIVED refresh token (opaque UUID — not a JWT)
  // Stored in database so it can be revoked
  const refreshToken = uuidv4();
  const now          = Date.now();

  refreshTokens.set(refreshToken, {
    username:  username,
    issuedAt:  new Date(now),
    expiresAt: new Date(now + REFRESH_TOKEN_TTL * 1000),
    used:      false,
  });

  res.json({
    ok:                true,
    accessToken:       accessToken,
    refreshToken:      refreshToken,
    expiresIn:         ACCESS_TOKEN_TTL,
    refreshExpiresIn:  REFRESH_TOKEN_TTL,
    note:              `Access token expires in ${ACCESS_TOKEN_TTL}s. Refresh token expires in 7 days.`,
    tip:               'Watch the countdown! After 30 seconds, the access token will be rejected.',
  });
});

// -----------------------------------------------
// POST /refresh/api/token
// Exchange a refresh token for a new access token
// (also rotates the refresh token)
// -----------------------------------------------
router.post('/api/token', (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      ok:    false,
      error: 'No refresh token provided',
      hint:  'Send: { "refreshToken": "<your-refresh-token>" }',
    });
  }

  // Look up the refresh token in our store
  const tokenData = refreshTokens.get(refreshToken);

  if (!tokenData) {
    return res.status(401).json({
      ok:    false,
      error: 'Invalid refresh token',
      hint:  'The refresh token was not found. It may have been rotated or never existed.',
    });
  }

  // Check if it's been used already (rotation security check)
  if (tokenData.used) {
    // This indicates potential token theft! In production, you'd revoke ALL
    // refresh tokens for this user and force re-login.
    return res.status(401).json({
      ok:      false,
      error:   'Refresh token already used (rotation violation)',
      hint:    'This token was already exchanged for a new one. In production, this triggers a security alert!',
      warning: 'If you did not do this, your refresh token may have been stolen.',
    });
  }

  // Check if it's expired
  if (new Date() > tokenData.expiresAt) {
    refreshTokens.delete(refreshToken);
    return res.status(401).json({
      ok:    false,
      error: 'Refresh token expired',
      hint:  'Please login again to get new tokens.',
    });
  }

  // === TOKEN ROTATION ===
  // Mark the old token as used (invalidate it)
  tokenData.used = true;
  refreshTokens.set(refreshToken, tokenData);

  // Issue a new access token
  const user = USERS[tokenData.username];
  const newAccessToken = jwt.sign(
    { sub: tokenData.username, name: user.name, role: user.role, type: 'access' },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );

  // Issue a new refresh token (rotation — old one is now invalid)
  const newRefreshToken = uuidv4();
  const now             = Date.now();

  refreshTokens.set(newRefreshToken, {
    username:  tokenData.username,
    issuedAt:  new Date(now),
    expiresAt: new Date(now + REFRESH_TOKEN_TTL * 1000),
    used:      false,
  });

  res.json({
    ok:           true,
    accessToken:  newAccessToken,
    refreshToken: newRefreshToken,  // New refresh token (old one is now invalid)
    expiresIn:    ACCESS_TOKEN_TTL,
    note:         'Token rotated! The old refresh token is now invalid. Use the new refresh token for next rotation.',
  });
});

// -----------------------------------------------
// GET /refresh/api/protected
// Protected route that validates the short-lived access token
// -----------------------------------------------
router.get('/api/protected', (req, res) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok:    false,
      error: 'Missing Bearer token',
      hint:  'Send: Authorization: Bearer <access-token>',
    });
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, JWT_SECRET);

    // Make sure this is an access token, not a refresh token
    if (payload.type !== 'access') {
      return res.status(401).json({
        ok:    false,
        error: 'Wrong token type',
        hint:  'This endpoint requires an access token, not a refresh token.',
      });
    }

    const now     = Math.floor(Date.now() / 1000);
    const ttl     = payload.exp - now;

    res.json({
      ok:        true,
      user:      payload.sub,
      name:      payload.name,
      role:      payload.role,
      message:   `Protected resource accessed! Token valid for ${ttl} more seconds.`,
      expiresIn: ttl,
    });
  } catch (err) {
    const isExpired = err.name === 'TokenExpiredError';

    res.status(401).json({
      ok:      false,
      error:   isExpired ? 'Access token expired' : err.message,
      hint:    isExpired
        ? 'Call POST /refresh/api/token with your refresh token to get a new access token!'
        : 'Token verification failed',
      expired: isExpired,
    });
  }
});

module.exports = router;
