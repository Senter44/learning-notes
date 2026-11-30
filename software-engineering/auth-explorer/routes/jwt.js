// ============================================================
// routes/jwt.js — JSON Web Token (JWT / Bearer) demo
// ============================================================
// How it works:
//   1. Client POSTs credentials → Server creates a signed JWT
//   2. Client stores the JWT (usually localStorage or memory)
//   3. Client sends Authorization: Bearer <token> on every request
//   4. Server verifies the signature — no database lookup needed!
//
// JWT structure: header.payload.signature (base64url encoded)
//   Header:    { alg: "HS256", typ: "JWT" }
//   Payload:   { sub, name, role, iat, exp, ... }
//   Signature: HMACSHA256(base64(header) + "." + base64(payload), secret)
//
// Key insight: JWTs are STATELESS — the server doesn't need to store anything.
// Verification only requires the secret key.
// ============================================================

const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const { USERS } = require('../data/store');

const JWT_SECRET  = process.env.JWT_SECRET || 'auth-explorer-jwt-secret-dev';
const JWT_EXPIRES = '15m'; // 15 minutes for normal JWT demo

// -----------------------------------------------
// Helper: decode JWT into its three visual parts
// (for display in the UI with color coding)
// -----------------------------------------------
function decodeJwtParts(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    return {
      header:    JSON.parse(Buffer.from(parts[0], 'base64url').toString()),
      payload:   JSON.parse(Buffer.from(parts[1], 'base64url').toString()),
      signature: parts[2],
      raw: {
        header:    parts[0],
        payload:   parts[1],
        signature: parts[2],
      },
    };
  } catch (e) {
    return null;
  }
}

// -----------------------------------------------
// GET /jwt — Render the JWT demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('jwt', { title: 'JWT / Bearer', active: 'jwt' });
});

// -----------------------------------------------
// POST /jwt/api/login
// Validate credentials and issue a JWT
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

  // Sign the JWT with the user's claims as the payload
  // The secret key is used to create the signature — only the server knows it
  const token = jwt.sign(
    {
      sub:   username,    // Subject (who this token is about)
      name:  user.name,
      email: user.email,
      role:  user.role,
    },
    JWT_SECRET,
    {
      expiresIn: JWT_EXPIRES,
      issuer:    'auth-explorer',  // iss claim
      audience:  'auth-explorer-client',  // aud claim
    }
  );

  // Decode the token for display (without verifying — just for showing the structure)
  const decoded = decodeJwtParts(token);

  res.json({
    ok:      true,
    token:   token,
    decoded: decoded,
    note:    'Store this token in memory (not localStorage!) and send it as "Authorization: Bearer <token>"',
  });
});

// -----------------------------------------------
// GET /jwt/api/protected
// A protected endpoint that requires a valid Bearer token
// -----------------------------------------------
router.get('/api/protected', (req, res) => {
  const authHeader = req.headers['authorization'];

  // Step 1: Check the header format
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok:    false,
      error: 'Missing or malformed Authorization header',
      hint:  'Send: Authorization: Bearer <your-jwt-token>',
    });
  }

  const token = authHeader.slice(7); // Remove "Bearer "

  // Step 2: Verify the token (signature + expiry)
  // This does NOT require a database lookup — just the secret key!
  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      issuer:   'auth-explorer',
      audience: 'auth-explorer-client',
    });

    res.json({
      ok:      true,
      user:    payload.sub,
      name:    payload.name,
      role:    payload.role,
      message: `Hello ${payload.name}! JWT verified successfully.`,
      tokenInfo: {
        issuedAt:  new Date(payload.iat * 1000).toISOString(),
        expiresAt: new Date(payload.exp * 1000).toISOString(),
        issuer:    payload.iss,
        audience:  payload.aud,
      },
      note: 'The server verified this token using only its secret key — no database lookup!',
    });
  } catch (err) {
    // jwt.verify throws specific errors we can explain
    let hint = 'Unknown verification error';
    if (err.name === 'TokenExpiredError') {
      hint = 'The token has expired. Login again to get a new one.';
    } else if (err.name === 'JsonWebTokenError') {
      hint = `Signature verification failed: ${err.message}. The token may have been tampered with.`;
    } else if (err.name === 'NotBeforeError') {
      hint = 'The token is not yet valid (nbf claim is in the future).';
    }

    res.status(401).json({
      ok:        false,
      error:     err.name,
      message:   err.message,
      hint:      hint,
    });
  }
});

// -----------------------------------------------
// POST /jwt/api/decode
// Decode a JWT without verifying the signature
// (plus attempts verification so you can compare)
// Great for tamper testing!
// -----------------------------------------------
router.post('/api/decode', (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({
      ok:    false,
      error: 'No token provided',
      hint:  'Send: { "token": "<your-jwt>" }',
    });
  }

  // Decode without verifying (useful for inspecting any JWT)
  const decoded = jwt.decode(token, { complete: true });

  if (!decoded) {
    return res.status(400).json({
      ok:    false,
      error: 'Invalid JWT format',
      hint:  'JWT must be three base64url segments separated by dots: header.payload.signature',
    });
  }

  // Also attempt full verification to show what fails
  let valid       = false;
  let verifyError = null;
  try {
    jwt.verify(token, JWT_SECRET, {
      issuer:   'auth-explorer',
      audience: 'auth-explorer-client',
    });
    valid = true;
  } catch (err) {
    verifyError = {
      type:    err.name,
      message: err.message,
      hint:    err.name === 'JsonWebTokenError'
        ? 'Signature mismatch! The header+payload were changed after signing, or a different secret was used.'
        : err.name === 'TokenExpiredError'
        ? 'Token expired. The exp claim is in the past.'
        : err.message,
    };
  }

  res.json({
    header:      decoded.header,
    payload:     decoded.payload,
    signature:   decoded.signature,
    valid:       valid,
    error:       verifyError,
    explanation: valid
      ? 'Signature is valid — this token was issued by this server and has not been tampered with.'
      : 'Signature is invalid — either the token was tampered with, or it was issued by a different server.',
  });
});

module.exports = router;
