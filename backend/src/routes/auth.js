const express = require('express');
const passport = require('passport');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../models/database');
const { generateToken, authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Google OAuth routes
router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email']
}));

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login?error=google_auth_failed' }),
  (req, res) => {
    // Generate JWT token
    const token = generateToken(req.user);
    // Redirect to frontend with token
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback?token=${token}`);
  }
);

// Microsoft OAuth routes
router.get('/microsoft', passport.authenticate('microsoft', {
  scope: ['user.read']
}));

router.get('/microsoft/callback',
  passport.authenticate('microsoft', { failureRedirect: '/login?error=microsoft_auth_failed' }),
  (req, res) => {
    const token = generateToken(req.user);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback?token=${token}`);
  }
);

// Demo login (for development/testing without OAuth)
router.post('/demo-login', (req, res) => {
  const { name, email, badgeNumber, department } = req.body;

  if (!email) {
    return res.status(400).json({ error: { message: 'Email is required' } });
  }

  // Find or create demo user
  let user = db.prepare('SELECT * FROM users WHERE email = ? AND provider = ?').get(email, 'demo');

  if (!user) {
    const userId = uuidv4();
    db.prepare(`
      INSERT INTO users (id, email, name, provider, provider_id, badge_number, department)
      VALUES (?, ?, ?, 'demo', ?, ?, ?)
    `).run(userId, email, name || 'Demo User', uuidv4(), badgeNumber || '', department || '');

    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  }

  const token = generateToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

// Get current user
router.get('/me', authenticateToken, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// Update user profile
router.put('/me', authenticateToken, (req, res) => {
  const { name, badgeNumber, department } = req.body;

  db.prepare(`
    UPDATE users SET name = COALESCE(?, name), badge_number = ?, department = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, badgeNumber, department, req.user.id);

  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updatedUser) });
});

// Logout
router.post('/logout', (req, res) => {
  req.logout && req.logout(() => {});
  res.json({ message: 'Logged out successfully' });
});

// Helper to remove sensitive data from user object
function sanitizeUser(user) {
  if (!user) return null;
  const { provider_id, ...safeUser } = user;
  return safeUser;
}

module.exports = router;
