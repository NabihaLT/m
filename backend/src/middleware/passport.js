const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MicrosoftStrategy = require('passport-microsoft').Strategy;
const { db } = require('../models/database');
const { v4: uuidv4 } = require('uuid');

function configurePassport(passport) {
  // Serialize user for session
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser((id, done) => {
    try {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      done(null, user);
    } catch (err) {
      done(err, null);
    }
  });

  // Google OAuth Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback'
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        const user = findOrCreateUser(profile, 'google');
        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    }));
  }

  // Microsoft OAuth Strategy (Outlook)
  if (process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET) {
    passport.use(new MicrosoftStrategy({
      clientID: process.env.MICROSOFT_CLIENT_ID,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
      callbackURL: process.env.MICROSOFT_CALLBACK_URL || '/api/auth/microsoft/callback',
      scope: ['user.read']
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        const user = findOrCreateUser(profile, 'microsoft');
        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    }));
  }
}

function findOrCreateUser(profile, provider) {
  const email = profile.emails && profile.emails[0] ? profile.emails[0].value : `${profile.id}@${provider}.local`;
  const name = profile.displayName || profile.name?.givenName || 'Unknown User';
  const avatarUrl = profile.photos && profile.photos[0] ? profile.photos[0].value : null;

  // Check if user exists
  let user = db.prepare('SELECT * FROM users WHERE provider = ? AND provider_id = ?').get(provider, profile.id);

  if (!user) {
    // Create new user
    const userId = uuidv4();
    db.prepare(`
      INSERT INTO users (id, email, name, avatar_url, provider, provider_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, email, name, avatarUrl, provider, profile.id);

    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  } else {
    // Update user info
    db.prepare(`
      UPDATE users SET name = ?, avatar_url = ?, email = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name, avatarUrl, email, user.id);

    user = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  }

  return user;
}

module.exports = configurePassport;
