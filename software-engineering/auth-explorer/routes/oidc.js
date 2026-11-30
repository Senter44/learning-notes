// ============================================================
// routes/oidc.js — OpenID Connect (OIDC) demo
// ============================================================
// OIDC vs OAuth2:
//   OAuth2 answers:  "What can this app DO on behalf of the user?"
//   OIDC answers:    "WHO is this user?"
//
// OIDC is an IDENTITY LAYER built on top of OAuth2.
// It adds one key thing: the ID Token — a JWT containing user identity claims.
//
// ID Token claims:
//   iss   = Issuer (who created this token)
//   sub   = Subject (unique user ID, never changes even if email changes)
//   aud   = Audience (which app this token is for)
//   iat   = Issued At (Unix timestamp)
//   exp   = Expiration (Unix timestamp)
//   name  = Full name
//   email = Email address
//   picture = Profile photo URL
//
// Note: GitHub's OAuth2 does NOT issue real OIDC ID tokens.
// This demo SIMULATES what an OIDC provider (Google, Auth0, etc.) would return.
// ============================================================

const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'auth-explorer-jwt-secret-dev';

// -----------------------------------------------
// GET /oidc — Render the OIDC demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('oidc', {
    title:        'OpenID Connect',
    active:       'oidc',
    isConfigured: !!process.env.GITHUB_CLIENT_ID,
    user:         req.user || null,
  });
});

// -----------------------------------------------
// GET /oidc/api/simulate
// Simulate what an OIDC provider would return as an ID Token
// Requires the user to be authenticated via GitHub OAuth first
// -----------------------------------------------
router.get('/api/simulate', (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      ok:    false,
      error: 'Not authenticated',
      hint:  'Login via GitHub OAuth first (visit /oauth/login), then come back here.',
    });
  }

  const profile = req.user;

  // Build the OIDC ID Token payload
  // These are the standard OIDC claims that any OIDC provider would include
  const idTokenPayload = {
    // Required OIDC claims
    iss:     'http://localhost:3002',                              // Issuer
    sub:     String(profile.id),                                  // Subject (unique user ID)
    aud:     process.env.GITHUB_CLIENT_ID || 'demo-client',       // Audience (your app)
    iat:     Math.floor(Date.now() / 1000),                       // Issued at
    exp:     Math.floor(Date.now() / 1000) + 3600,                // Expires in 1 hour

    // Standard identity claims
    name:    profile.displayName || profile.username,
    email:   profile.emails?.[0]?.value || null,
    picture: profile.photos?.[0]?.value || null,

    // Additional claims
    preferred_username: profile.username,
    profile_url:        profile.profileUrl,

    // Mark this as an ID token (not an access token)
    token_type: 'id_token',
  };

  // Sign the ID token — in a real OIDC provider, this would use RSA (RS256)
  // We use HS256 (HMAC-SHA256) for simplicity
  const idToken = jwt.sign(idTokenPayload, JWT_SECRET, { algorithm: 'HS256' });

  // Decode it for display
  const parts = idToken.split('.');
  const decodedHeader  = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
  const decodedPayload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());

  res.json({
    ok:       true,
    idToken:  idToken,
    decoded: {
      header:    decodedHeader,
      payload:   decodedPayload,
      signature: parts[2],
    },
    explanation: {
      iss:     'The issuer — who created and signed this token. Your app must verify this matches the expected provider.',
      sub:     'Subject — a unique, stable identifier for this user. Use this as your user ID in your database, not email (emails change).',
      aud:     'Audience — this token was issued FOR your specific app. Reject tokens with a different aud.',
      iat:     'Issued At — when this token was created (Unix timestamp).',
      exp:     'Expiration — reject this token after this time to prevent replay attacks.',
      name:    'Human-readable name — for display purposes only.',
      email:   'User\'s email — convenient, but use "sub" as the primary identifier.',
      picture: 'Profile photo URL — for avatar display.',
    },
    comparison: {
      oauth2: 'GitHub gave us an ACCESS TOKEN — proves "this app can read your GitHub profile"',
      oidc:   'The ID Token above proves "this USER is authenticated as sub=' + String(profile.id) + '"',
    },
    note: 'GitHub does not natively issue OIDC ID tokens. This is a SIMULATION showing what Google/Auth0/Okta would return.',
  });
});

module.exports = router;
