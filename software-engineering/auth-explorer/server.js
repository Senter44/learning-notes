// ============================================================
// server.js — Auth Explorer main entry point
// ============================================================
// This file wires together all middleware and routes.
// Each route file demonstrates a different authentication method.
// ============================================================

require('dotenv').config();

const express        = require('express');
const session        = require('express-session');
const cookieParser   = require('cookie-parser');
const passport       = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
const path           = require('path');

const app  = express();
const PORT = process.env.PORT || 3002;

// -----------------------------------------------
// Template engine: EJS
// Views are in the /views directory
// -----------------------------------------------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// -----------------------------------------------
// Core middleware
// -----------------------------------------------
app.use(express.json());                               // Parse JSON request bodies
app.use(express.urlencoded({ extended: true }));       // Parse HTML form submissions
app.use(cookieParser());                               // Parse Cookie header into req.cookies
app.use(express.static(path.join(__dirname, 'public'))); // Serve static files (CSS, JS)

// -----------------------------------------------
// Session middleware (express-session)
// This creates the connect.sid cookie and maintains
// server-side session state in memory.
// -----------------------------------------------
app.use(session({
  secret:            process.env.SESSION_SECRET || 'auth-explorer-dev-secret',
  resave:            false,           // Don't save session if unmodified
  saveUninitialized: false,           // Don't create session until something is stored
  cookie: {
    maxAge: 1000 * 60 * 60,          // 1 hour
    httpOnly: true,                  // JS can't read the cookie (XSS protection)
    sameSite: 'lax',                 // CSRF protection
  },
}));

// -----------------------------------------------
// Passport.js — handles OAuth / OIDC flows
// -----------------------------------------------
app.use(passport.initialize());
app.use(passport.session());

// Passport needs to serialize/deserialize user objects to/from the session.
// For our demo, we just store the whole user object (fine for small objects).
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

// -----------------------------------------------
// GitHub OAuth2 Strategy
// Only registered if credentials are provided in .env
// Students can use all other auth methods without GitHub credentials.
// -----------------------------------------------
if (process.env.GITHUB_CLIENT_ID) {
  passport.use(new GitHubStrategy(
    {
      clientID:     process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL:  process.env.GITHUB_CALLBACK_URL || 'http://localhost:3002/oauth/callback',
    },
    (accessToken, refreshToken, profile, done) => {
      // Store the access token on the profile so we can display it in the UI.
      // In a real app you'd store this in your database.
      profile.accessToken = accessToken;
      return done(null, profile);
    }
  ));
  console.log('  GitHub OAuth strategy registered ✓');
} else {
  console.log('  GitHub OAuth not configured (set GITHUB_CLIENT_ID in .env)');
}

// -----------------------------------------------
// Digest Auth nonce storage
// Map<nonce, { createdAt, used }>
// Nonces are single-use challenges for Digest Auth
// -----------------------------------------------
app.locals.digestNonces = new Map();

// Clean up expired nonces every 5 minutes
setInterval(() => {
  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
  for (const [nonce, data] of app.locals.digestNonces) {
    if (data.createdAt < fiveMinutesAgo) {
      app.locals.digestNonces.delete(nonce);
    }
  }
}, 5 * 60 * 1000);

// -----------------------------------------------
// Route mounting
// Each route file is a self-contained auth demo
// -----------------------------------------------
app.use('/',          require('./routes/index'));
app.use('/basic',     require('./routes/basic'));
app.use('/digest',    require('./routes/digest'));
app.use('/apikey',    require('./routes/apikey'));
app.use('/session',   require('./routes/session'));
app.use('/jwt',       require('./routes/jwt'));
app.use('/refresh',   require('./routes/refresh'));
app.use('/oauth',     require('./routes/oauth'));
app.use('/oidc',      require('./routes/oidc'));
app.use('/sso',       require('./routes/sso'));

// -----------------------------------------------
// Global error handler
// -----------------------------------------------
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    ok:    false,
    error: 'Internal server error',
    hint:  err.message,
  });
});

// -----------------------------------------------
// Start server
// -----------------------------------------------
app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════╗
  ║         Auth Explorer is running          ║
  ╠═══════════════════════════════════════════╣
  ║  http://localhost:${PORT}                   ║
  ║                                           ║
  ║  Demo credentials:                        ║
  ║    alice / password123  (admin)           ║
  ║    bob   / letmein      (user)            ║
  ╚═══════════════════════════════════════════╝
  `);
});
