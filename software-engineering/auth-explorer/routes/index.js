// ============================================================
// routes/index.js — Home page and comparison reference page
// ============================================================

const express = require('express');
const router  = express.Router();

// GET / — Landing page with overview of all auth methods
router.get('/', (req, res) => {
  res.render('index', { title: 'Home', active: 'home' });
});

// GET /comparison — SAML vs OIDC static reference page
router.get('/comparison', (req, res) => {
  res.render('comparison', { title: 'SAML vs OIDC', active: 'comparison' });
});

module.exports = router;
