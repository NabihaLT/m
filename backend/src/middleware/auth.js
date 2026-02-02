const jwt = require('jsonwebtoken');
const { db } = require('../models/database');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
  // Check for session-based auth first
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  // Then check for JWT token
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: { message: 'Authentication required' } });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: { message: 'Invalid or expired token' } });
    }

    // Get user from database
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);

    if (!user) {
      return res.status(403).json({ error: { message: 'User not found' } });
    }

    req.user = user;
    next();
  });
}

// Generate JWT token
function generateToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Optional auth - doesn't fail if not authenticated
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (!err && decoded) {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);
      if (user) {
        req.user = user;
      }
    }
    next();
  });
}

module.exports = { authenticateToken, generateToken, optionalAuth };
