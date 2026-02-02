const express = require('express');
const { db } = require('../models/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all source tags
router.get('/', authenticateToken, (req, res) => {
  const tags = db.prepare('SELECT * FROM source_tags ORDER BY name').all();
  res.json({ tags });
});

// Get single source tag
router.get('/:id', authenticateToken, (req, res) => {
  const tag = db.prepare('SELECT * FROM source_tags WHERE id = ?').get(req.params.id);

  if (!tag) {
    return res.status(404).json({ error: { message: 'Source tag not found' } });
  }

  res.json({ tag });
});

module.exports = router;
