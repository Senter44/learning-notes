// ============================================================
// routes/basic.js — HTTP Basic Authentication demo
// ============================================================
// How it works:
//   1. Client encodes "username:password" as Base64
//   2. Sends Authorization: Basic <base64> header on every request
//   3. Server decodes the header and checks credentials
//
// Security note: Base64 is NOT encryption — it's trivially reversible.
// Basic Auth is only safe over HTTPS.
// ============================================================

const express = require('express');
const router  = express.Router();
const { USERS } = require('../data/store');

// -----------------------------------------------
// Helper: Parse and validate Basic Auth header
// Returns { ok, username, user } or { ok: false, error }
// -----------------------------------------------
function parseBasicAuth(authHeader) {
  // Step 1: Check that the header exists and starts with "Basic "
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return { ok: false, error: 'Missing Authorization header', hint: 'Send: Authorization: Basic <base64(username:password)>' };
  }

  // Step 2: Extract the base64 portion and decode it
  const base64Part = authHeader.slice(6); // Remove "Basic "
  let decoded;
  try {
    decoded = Buffer.from(base64Part, 'base64').toString('utf8');
  } catch (e) {
    return { ok: false, error: 'Invalid base64 encoding', hint: 'The value after "Basic " must be valid base64' };
  }

  // Step 3: Split on the FIRST colon (passwords may contain colons)
  const colonIndex = decoded.indexOf(':');
  if (colonIndex === -1) {
    return { ok: false, error: 'Invalid credentials format', hint: 'Decoded value must be "username:password"' };
  }

  const username = decoded.slice(0, colonIndex);
  const password = decoded.slice(colonIndex + 1);

  // Step 4: Look up the user in our database
  const user = USERS[username];
  if (!user || user.password !== password) {
    return { ok: false, error: 'Invalid credentials', hint: 'Try alice:password123 or bob:letmein' };
  }

  return { ok: true, username, decoded, base64: base64Part, user };
}

// -----------------------------------------------
// GET /basic — Render the Basic Auth demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('basic', { title: 'Basic Auth', active: 'basic' });
});

// -----------------------------------------------
// POST /basic/api/login
// Validates Basic Auth credentials and returns decoded info
// This endpoint is for demonstrating the login handshake
// -----------------------------------------------
router.post('/api/login', (req, res) => {
  const result = parseBasicAuth(req.headers['authorization']);

  if (!result.ok) {
    // 401 Unauthorized — include WWW-Authenticate to tell the client what we expect
    return res.status(401)
      .set('WWW-Authenticate', 'Basic realm="Auth Explorer"')
      .json({ ok: false, error: result.error, hint: result.hint });
  }

  res.json({
    ok:        true,
    user:      result.username,
    name:      result.user.name,
    role:      result.user.role,
    // Show the raw header values so students can see the encoding
    rawHeader: req.headers['authorization'],
    base64:    result.base64,
    decoded:   result.decoded,
  });
});

// -----------------------------------------------
// GET /basic/api/protected
// A protected resource — validates Basic Auth on every request
// (No session — credentials must be sent with EVERY request)
// -----------------------------------------------
router.get('/api/protected', (req, res) => {
  const result = parseBasicAuth(req.headers['authorization']);

  if (!result.ok) {
    return res.status(401)
      .set('WWW-Authenticate', 'Basic realm="Auth Explorer"')
      .json({ ok: false, error: result.error, hint: result.hint });
  }

  res.json({
    ok:      true,
    user:    result.username,
    role:    result.user.role,
    message: `Hello, ${result.user.name}! You accessed a Basic Auth protected resource.`,
    note:    'Notice: credentials were sent in this request header — Basic Auth has no session/cookie concept.',
  });
});

module.exports = router;
