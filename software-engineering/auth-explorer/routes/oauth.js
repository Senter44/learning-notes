// ============================================================
// routes/oauth.js — OAuth 2.0 Authorization Code Flow demo
// ============================================================
// OAuth 2.0 answers the question: "Can this app act on behalf of this user?"
//
// Authorization Code Flow (most secure):
//   1. User clicks "Login with GitHub"
//   2. App redirects to GitHub with: client_id, scope, redirect_uri, state
//   3. User logs in on GitHub and approves the requested permissions
//   4. GitHub redirects back with a short-lived authorization CODE
//   5. App's SERVER exchanges the code for an access token (POST to GitHub)
//   6. App uses the access token to call GitHub's API
//
// Why is this secure?
//   - The access token never passes through the browser URL
//   - The code exchange happens server-to-server
//   - Scopes limit what the app can do
// ============================================================

const express  = require('express');
const router   = express.Router();
const passport = require('passport');

// -----------------------------------------------
// GET /oauth — Render the OAuth demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  const isConfigured = !!process.env.GITHUB_CLIENT_ID;

  res.render('oauth', {
    title:        'OAuth 2.0',
    active:       'oauth',
    isConfigured: isConfigured,
    user:         req.user || null,
    success:      req.query.success === '1',
  });
});

// -----------------------------------------------
// GET /oauth/login
// Step 1-3: Redirect to GitHub's authorization page
// Passport generates the correct URL with state parameter
// -----------------------------------------------
router.get('/login', (req, res, next) => {
  if (!process.env.GITHUB_CLIENT_ID) {
    return res.redirect('/oauth?error=not_configured');
  }

  // passport.authenticate redirects the user to GitHub
  // GitHub will ask them to log in and approve the requested scopes
  passport.authenticate('github', {
    scope: ['read:user', 'user:email'],
    // state parameter is automatically managed by passport for CSRF protection
  })(req, res, next);
});

// -----------------------------------------------
// GET /oauth/callback
// Step 4-6: GitHub redirects here with the authorization code
// Passport handles the code→token exchange automatically
// -----------------------------------------------
router.get('/callback',
  (req, res, next) => {
    if (!process.env.GITHUB_CLIENT_ID) {
      return res.redirect('/oauth');
    }
    next();
  },
  passport.authenticate('github', {
    failureRedirect: '/oauth?error=auth_failed',
    failureMessage:  true,
  }),
  (req, res) => {
    // If we get here, authentication succeeded
    // req.user now contains the GitHub profile + access token
    res.redirect('/oauth?success=1');
  }
);

// -----------------------------------------------
// POST /oauth/api/logout
// Clear the Passport session
// -----------------------------------------------
router.post('/api/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
    req.session.destroy();
    res.redirect('/oauth');
  });
});

module.exports = router;
