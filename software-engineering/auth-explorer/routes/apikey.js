// ============================================================
// routes/apikey.js — API Key Authentication demo
// ============================================================
// How it works:
//   1. Client is issued a long random token (the "API key")
//   2. Client sends the key on every request, either via:
//      - HTTP Header: X-API-Key: ak_live_xxxx  (preferred)
//      - Query string: ?api_key=ak_live_xxxx    (convenient but less secure)
//   3. Server looks up the key in its database
//
// Common in: REST APIs, developer tools, SaaS platforms
// Not suitable for: user-facing apps (key can't be rotated easily per user)
// ============================================================

const express = require('express');
const router  = express.Router();
const crypto  = require('crypto');
const { USERS, apiKeys } = require('../data/store');

// -----------------------------------------------
// GET /apikey — Render the API Key demo page
// -----------------------------------------------
router.get('/', (req, res) => {
  res.render('apikey', { title: 'API Keys', active: 'apikey' });
});

// -----------------------------------------------
// POST /apikey/api/generate
// Generate a new API key for a user
// Body: { label, username }
// -----------------------------------------------
router.post('/api/generate', (req, res) => {
  const { label, username } = req.body;

  if (!username || !USERS[username]) {
    return res.status(400).json({
      ok:    false,
      error: `User "${username}" not found`,
      hint:  'Use alice or bob',
    });
  }

  // Generate a cryptographically random API key
  // 20 bytes = 40 hex chars → prefixed with 'ak_' for easy identification
  const randomPart = crypto.randomBytes(20).toString('hex');
  const key        = `ak_${randomPart}`;

  // Store the key in our in-memory database
  apiKeys.set(key, {
    label:     label || 'Unnamed Key',
    owner:     username,
    createdAt: new Date(),
  });

  res.json({
    ok:        true,
    key:       key,
    label:     label || 'Unnamed Key',
    owner:     username,
    createdAt: new Date(),
    warning:   'Store this key safely — it will only be shown once in a real system!',
  });
});

// -----------------------------------------------
// GET /apikey/api/keys
// List all API keys (showing partial key for security)
// -----------------------------------------------
router.get('/api/keys', (req, res) => {
  const keys = [];
  for (const [key, data] of apiKeys) {
    keys.push({
      // Never return the full key in a list — show only a prefix
      keyPreview: key.slice(0, 10) + '...' + key.slice(-4),
      label:      data.label,
      owner:      data.owner,
      createdAt:  data.createdAt,
    });
  }

  res.json({
    ok:    true,
    count: keys.length,
    keys:  keys,
    note:  'Full key values are masked — only the issuing endpoint returns the full key',
  });
});

// -----------------------------------------------
// GET /apikey/api/protected
// A protected resource that accepts API keys
// Supports both header and query param methods
// -----------------------------------------------
router.get('/api/protected', (req, res) => {
  // Check for API key in header first (preferred method — not logged in URLs)
  // Then fall back to query parameter (convenient but keys show in server logs)
  const headerKey = req.headers['x-api-key'];
  const queryKey  = req.query.api_key;
  const apiKey    = headerKey || queryKey;

  if (!apiKey) {
    return res.status(401).json({
      ok:    false,
      error: 'No API key provided',
      hint:  'Send X-API-Key header or ?api_key= query param. Demo key: ak_live_demo1234567890abcdef',
    });
  }

  // Look up the key in our database
  const keyData = apiKeys.get(apiKey);
  if (!keyData) {
    return res.status(401).json({
      ok:    false,
      error: 'Invalid API key',
      hint:  'The key was not found in our database. Generate one at POST /apikey/api/generate',
    });
  }

  res.json({
    ok:      true,
    key:     apiKey.slice(0, 6) + '...',  // Only show prefix in response
    owner:   keyData.owner,
    label:   keyData.label,
    message: `Access granted to ${keyData.owner}'s key "${keyData.label}"`,
    method:  headerKey ? 'X-API-Key header' : 'api_key query parameter',
    tip:     headerKey
      ? 'Good! Header method keeps the key out of server access logs and browser history.'
      : 'Query param works but the key appears in URLs, server logs, and browser history. Prefer the header method.',
  });
});

module.exports = router;
