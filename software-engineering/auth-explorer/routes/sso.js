// ============================================================
// routes/sso.js — Single Sign-On (SSO) demo
// ============================================================
// How SSO works:
//   1. User logs in ONCE to the Identity Provider (IdP)
//   2. The IdP establishes a session
//   3. When the user visits App A or App B, they check with the IdP
//   4. Since there's already an IdP session, the apps grant access WITHOUT
//      asking for credentials again
//   5. Logout from the IdP → ALL apps lose access (Single Logout)
//
// This demo simulates SSO on the SAME origin (localhost:3002).
// In reality, SSO works across DIFFERENT domains using:
//   - Shared session cookies on same subdomain (*.company.com)
//   - IdP redirect flow (browser redirects to IdP, gets token, redirects back)
//   - Token-based (app gets a signed assertion from IdP)
//
// Popular SSO protocols: SAML 2.0, OpenID Connect, CAS
// ============================================================

const express = require('express');
const router  = express.Router();
const { USERS } = require('../data/store');

// -----------------------------------------------
// GET /sso — Render the SSO demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('sso', {
    title:   'Single Sign-On',
    active:  'sso',
    ssoUser: req.session.ssoUser || null,
  });
});

// -----------------------------------------------
// POST /sso/api/login
// Log in to the Identity Provider
// Sets a session that all "apps" can check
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

  // Establish the SSO session at the IdP level
  req.session.ssoUser = {
    username:     username,
    name:         user.name,
    email:        user.email,
    role:         user.role,
    loginTime:    new Date().toISOString(),
    appsAccessed: [],  // Track which apps have been accessed via SSO
  };

  res.json({
    ok:      true,
    message: `Logged in as ${user.name}. You now have SSO access to all connected apps.`,
    user:    req.session.ssoUser,
    note:    'This session cookie is shared across App A, App B, and the IdP (same origin in this demo).',
  });
});

// -----------------------------------------------
// GET /sso/api/status
// Check the current SSO session state
// -----------------------------------------------
router.get('/api/status', (req, res) => {
  if (!req.session.ssoUser) {
    return res.json({
      loggedIn:     false,
      user:         null,
      appsAccessed: [],
    });
  }

  res.json({
    loggedIn:     true,
    user:         req.session.ssoUser,
    appsAccessed: req.session.ssoUser.appsAccessed || [],
  });
});

// -----------------------------------------------
// GET /sso/api/app-a
// Simulates "App A" (CRM System) checking the SSO session
// -----------------------------------------------
router.get('/api/app-a', (req, res) => {
  if (!req.session.ssoUser) {
    return res.status(401).json({
      ok:    false,
      app:   'App A — CRM System',
      error: 'Not authenticated',
      hint:  'Login to the IdP first. In a real SSO system, you would be redirected to the login page automatically.',
    });
  }

  // Track that this app was accessed via SSO
  if (!req.session.ssoUser.appsAccessed.includes('app-a')) {
    req.session.ssoUser.appsAccessed.push('app-a');
  }

  res.json({
    ok:      true,
    app:     'App A — CRM System',
    user:    req.session.ssoUser.username,
    name:    req.session.ssoUser.name,
    role:    req.session.ssoUser.role,
    message: `Welcome to the CRM, ${req.session.ssoUser.name}! Access granted via SSO — no password needed.`,
    ssoNote: 'App A checked the shared IdP session and found you were already logged in.',
  });
});

// -----------------------------------------------
// GET /sso/api/app-b
// Simulates "App B" (Analytics Tool) checking the SSO session
// -----------------------------------------------
router.get('/api/app-b', (req, res) => {
  if (!req.session.ssoUser) {
    return res.status(401).json({
      ok:    false,
      app:   'App B — Analytics Tool',
      error: 'Not authenticated',
      hint:  'Login to the IdP first.',
    });
  }

  // Track that this app was accessed via SSO
  if (!req.session.ssoUser.appsAccessed.includes('app-b')) {
    req.session.ssoUser.appsAccessed.push('app-b');
  }

  res.json({
    ok:      true,
    app:     'App B — Analytics Tool',
    user:    req.session.ssoUser.username,
    name:    req.session.ssoUser.name,
    role:    req.session.ssoUser.role,
    message: `Welcome to Analytics, ${req.session.ssoUser.name}! Access granted via SSO.`,
    ssoNote: 'App B also found the same IdP session without requiring a separate login.',
  });
});

// -----------------------------------------------
// POST /sso/api/logout
// Single Logout — destroys the IdP session
// All apps immediately lose access
// -----------------------------------------------
router.post('/api/logout', (req, res) => {
  const username     = req.session.ssoUser?.username;
  const appsAccessed = req.session.ssoUser?.appsAccessed || [];

  // Remove just the SSO user from the session
  delete req.session.ssoUser;

  res.json({
    ok:      true,
    message: `${username || 'User'} logged out of the IdP.`,
    effect:  `Apps that were accessed (${appsAccessed.join(', ') || 'none'}) will now return 401.`,
    note:    'This is Single Logout (SLO) — one logout action revokes access across ALL connected apps.',
  });
});

module.exports = router;
