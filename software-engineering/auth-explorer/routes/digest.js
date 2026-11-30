// ============================================================
// routes/digest.js — HTTP Digest Authentication demo
// ============================================================
// How it works (two-step handshake):
//
//   Step 1 — Challenge:
//     Client requests a resource → Server responds 401 with a nonce
//     (WWW-Authenticate: Digest realm="...", nonce="...")
//
//   Step 2 — Response:
//     Client computes:
//       HA1 = MD5(username:realm:password)
//       HA2 = MD5(method:uri)
//       response = MD5(HA1:nonce:HA2)
//     Sends all these values in the Authorization header
//     Server does the SAME computation and compares
//
// Key advantage over Basic Auth: password is NEVER sent over the wire.
// ============================================================

const express = require('express');
const router  = express.Router();
const crypto  = require('crypto');
const { USERS } = require('../data/store');

const REALM = 'Auth Explorer';

// Helper: compute MD5 hash and return hex string
function md5(str) {
  return crypto.createHash('md5').update(str).digest('hex');
}

// -----------------------------------------------
// GET /digest — Render the Digest Auth demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('digest', { title: 'Digest Auth', active: 'digest' });
});

// -----------------------------------------------
// GET /digest/api/challenge
// Step 1: Generate a nonce and return the challenge
// The client must include this nonce in its response hash
// -----------------------------------------------
router.get('/api/challenge', (req, res) => {
  // Generate a random nonce — this is the "challenge" the client must incorporate
  // Nonces prevent replay attacks: each request uses a fresh nonce
  const nonce = crypto.randomBytes(16).toString('hex');

  // Store the nonce in app.locals so we can validate it later
  // In a real server, you'd use a cache with TTL
  req.app.locals.digestNonces.set(nonce, {
    createdAt: Date.now(),
    used:      false,
  });

  res.json({
    realm:     REALM,
    nonce:     nonce,
    algorithm: 'MD5',
    // Show what the actual WWW-Authenticate header would look like
    wwwAuthenticateHeader: `Digest realm="${REALM}", nonce="${nonce}", algorithm=MD5, qop=auth`,
  });
});

// -----------------------------------------------
// POST /digest/api/verify
// Step 2: Verify the client's computed response
// Body: { username, realm, nonce, uri, response }
// Returns each computation step for educational display
// -----------------------------------------------
router.post('/api/verify', (req, res) => {
  const { username, realm, nonce, uri, response } = req.body;

  // Validate inputs
  if (!username || !nonce || !uri || !response) {
    return res.status(400).json({
      ok:    false,
      error: 'Missing required fields',
      hint:  'Send: { username, realm, nonce, uri, response }',
    });
  }

  // Check that the nonce was issued by us (prevents forged nonces)
  const nonceData = req.app.locals.digestNonces.get(nonce);
  if (!nonceData) {
    return res.status(401).json({
      ok:    false,
      error: 'Invalid or expired nonce',
      hint:  'Call GET /digest/api/challenge first to get a fresh nonce',
    });
  }

  // Look up the user
  const user = USERS[username];
  if (!user) {
    return res.status(401).json({
      ok:    false,
      error: `User "${username}" not found`,
      hint:  'Try alice or bob',
    });
  }

  // -----------------------------------------------
  // Perform the Digest Auth computation
  // This is the SAME math the client should have done
  // -----------------------------------------------

  // HA1: Hash of username, realm, and password
  // This is the "secret" — it's what proves the client knows the password
  const ha1Input   = `${username}:${realm || REALM}:${user.password}`;
  const ha1        = md5(ha1Input);

  // HA2: Hash of the HTTP method and URI
  // This binds the auth to this specific request (prevents reuse for other endpoints)
  const ha2Input   = `POST:${uri}`;
  const ha2        = md5(ha2Input);

  // Final response: Hash of HA1, nonce, and HA2
  // The nonce makes this unique to this challenge — prevents replay attacks
  const expectedInput = `${ha1}:${nonce}:${ha2}`;
  const expected      = md5(expectedInput);

  // Compare (timing-safe would be crypto.timingSafeEqual in production)
  const isValid = response === expected;

  // Mark nonce as used (single-use for security)
  if (isValid) {
    req.app.locals.digestNonces.delete(nonce);
  }

  res.json({
    ok:    isValid,
    user:  isValid ? username : undefined,
    name:  isValid ? user.name : undefined,
    error: isValid ? undefined : 'Response hash does not match — wrong password or tampered nonce',
    hint:  isValid ? undefined : `Expected: ${expected}, Got: ${response}`,

    // Show all the computation steps — this is the educational part!
    steps: {
      ha1: {
        input:  ha1Input,
        label:  `MD5("${username}:${realm || REALM}:<password>")`,
        result: ha1,
        note:   'HA1 = MD5(username:realm:password) — proves knowledge of password without sending it',
      },
      ha2: {
        input:  ha2Input,
        label:  `MD5("POST:${uri}")`,
        result: ha2,
        note:   'HA2 = MD5(method:uri) — binds this auth to this specific HTTP request',
      },
      final: {
        input:    expectedInput,
        label:    `MD5("${ha1}:${nonce}:${ha2}")`,
        expected: expected,
        received: response,
        match:    isValid,
        note:     'response = MD5(HA1:nonce:HA2) — the nonce prevents replay attacks',
      },
    },
  });
});

module.exports = router;
