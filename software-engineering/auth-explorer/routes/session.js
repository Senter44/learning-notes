// ============================================================
// routes/session.js — Session-based Authentication demo
// ============================================================
// How it works:
//   1. Client POSTs credentials → Server validates them
//   2. Server creates a session (stores data server-side)
//   3. Server sends a Set-Cookie: connect.sid=<session-id> header
//   4. Browser automatically includes the cookie in every future request
//   5. Server looks up the session ID in its store to identify the user
//   6. On logout, server destroys the session
//
// Key insight: the cookie only holds a SESSION ID — not the user data itself.
// The actual data lives on the server. This is unlike JWTs where all data
// is in the token.
// ============================================================

const express = require('express');
const router  = express.Router();
const { USERS } = require('../data/store');

// -----------------------------------------------
// GET /session — Render the session demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('session', {
    title:  'Session Auth',
    active: 'session',
  });
});

// -----------------------------------------------
// POST /session/api/login
// Validate credentials and establish a session
// -----------------------------------------------
router.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  // Validate credentials against our user database
  const user = USERS[username];
  if (!user || user.password !== password) {
    return res.status(401).json({
      ok:    false,
      error: 'Invalid username or password',
      hint:  'Try alice:password123 or bob:letmein',
    });
  }

  // Store user info in the session (server-side)
  // express-session will:
  //   1. Assign a unique session ID
  //   2. Store this data under that ID in its session store (memory by default)
  //   3. Set a Set-Cookie header with the session ID
  req.session.user = {
    username: username,
    name:     user.name,
    role:     user.role,
    email:    user.email,
    loginAt:  new Date().toISOString(),
  };

  // req.sessionID is the actual cookie value (connect.sid)
  res.json({
    ok:        true,
    sessionId: req.sessionID,
    user:      req.session.user,
    message:   'Session created! The browser will now automatically send the connect.sid cookie.',
    cookieSet: `connect.sid=${req.sessionID}`,
    note:      'The session ID is just a random identifier — your data lives on the SERVER, not in the cookie.',
  });
});

// -----------------------------------------------
// GET /session/api/me
// Return the current user from the session
// (No credentials needed — just the cookie)
// -----------------------------------------------
router.get('/api/me', (req, res) => {
  // express-session automatically reads the connect.sid cookie,
  // looks up the session in its store, and populates req.session
  if (!req.session.user) {
    return res.status(401).json({
      ok:    false,
      error: 'No active session',
      hint:  'Login first via POST /session/api/login — the browser will receive a cookie',
    });
  }

  res.json({
    ok:        true,
    user:      req.session.user,
    sessionId: req.sessionID,
    message:   'Your identity was verified via the session cookie — no password needed!',
  });
});

// -----------------------------------------------
// POST /session/api/logout
// Destroy the session server-side
// -----------------------------------------------
router.post('/api/logout', (req, res) => {
  const username = req.session.user?.username;

  // Destroy the session in the server-side store
  // After this, the connect.sid cookie becomes invalid even if the browser still has it
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ ok: false, error: 'Failed to destroy session' });
    }

    // Clear the cookie from the browser too
    res.clearCookie('connect.sid');

    res.json({
      ok:      true,
      message: `Session for ${username || 'unknown user'} destroyed`,
      note:    'The session was deleted from the server. Even if the browser kept the cookie, it would be rejected.',
    });
  });
});

module.exports = router;
