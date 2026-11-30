// ============================================================
// data/store.js — In-memory "database" for Auth Explorer
// ============================================================
// This simulates a real database using plain JavaScript objects/Maps.
// In production you would replace this with PostgreSQL, MongoDB, etc.
// ============================================================

// ------------------------------------
// Mock user database
// Plain object: username → user record
// Passwords stored in plaintext for DEMO ONLY — never do this in production!
// ------------------------------------
const USERS = {
  alice: {
    password: 'password123',
    name:     'Alice Johnson',
    email:    'alice@example.com',
    role:     'admin',
  },
  bob: {
    password: 'letmein',
    name:     'Bob Smith',
    email:    'bob@example.com',
    role:     'user',
  },
};

// ------------------------------------
// In-memory API key store
// Map<key string, { label, owner, createdAt }>
// ------------------------------------
const apiKeys = new Map();

// Seed two demo keys so students have something to test with immediately
apiKeys.set('ak_live_demo1234567890abcdef', {
  label:     'Demo Key 1',
  owner:     'alice',
  createdAt: new Date(),
});
apiKeys.set('ak_live_bobkey9876543210xyz', {
  label:     'Bob\'s Key',
  owner:     'bob',
  createdAt: new Date(),
});

// ------------------------------------
// In-memory refresh token store
// Map<token string, { username, issuedAt, expiresAt, used }>
// "used" supports token rotation — once a refresh token is used to get
// a new access token, it's marked used and can't be reused (rotation).
// ------------------------------------
const refreshTokens = new Map();

module.exports = { USERS, apiKeys, refreshTokens };
