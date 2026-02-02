const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../models/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all cases for current user
router.get('/', authenticateToken, (req, res) => {
  const { status, search } = req.query;

  let query = 'SELECT * FROM cases WHERE user_id = ?';
  const params = [req.user.id];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  if (search) {
    query += ' AND (title LIKE ? OR case_number LIKE ? OR description LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ' ORDER BY updated_at DESC';

  const cases = db.prepare(query).all(...params);

  // Get message count for each case
  const casesWithCounts = cases.map(c => {
    const messageCount = db.prepare('SELECT COUNT(*) as count FROM messages WHERE case_id = ?').get(c.id);
    const attachmentCount = db.prepare('SELECT COUNT(*) as count FROM attachments WHERE case_id = ?').get(c.id);
    return {
      ...c,
      messageCount: messageCount.count,
      attachmentCount: attachmentCount.count
    };
  });

  res.json({ cases: casesWithCounts });
});

// Get single case
router.get('/:id', authenticateToken, (req, res) => {
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);

  if (!caseData) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  // Get counts
  const messageCount = db.prepare('SELECT COUNT(*) as count FROM messages WHERE case_id = ?').get(caseData.id);
  const attachmentCount = db.prepare('SELECT COUNT(*) as count FROM attachments WHERE case_id = ?').get(caseData.id);

  res.json({
    case: {
      ...caseData,
      messageCount: messageCount.count,
      attachmentCount: attachmentCount.count
    }
  });
});

// Create new case
router.post('/', authenticateToken, (req, res) => {
  const {
    title,
    caseNumber,
    description,
    incidentDate,
    incidentLocation,
    incidentType
  } = req.body;

  if (!title) {
    return res.status(400).json({ error: { message: 'Title is required' } });
  }

  const caseId = uuidv4();
  const generatedCaseNumber = caseNumber || `CASE-${Date.now().toString(36).toUpperCase()}`;

  db.prepare(`
    INSERT INTO cases (id, user_id, title, case_number, description, incident_date, incident_location, incident_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    caseId,
    req.user.id,
    title,
    generatedCaseNumber,
    description || '',
    incidentDate || null,
    incidentLocation || '',
    incidentType || ''
  );

  const newCase = db.prepare('SELECT * FROM cases WHERE id = ?').get(caseId);
  res.status(201).json({ case: newCase });
});

// Update case
router.put('/:id', authenticateToken, (req, res) => {
  const {
    title,
    caseNumber,
    description,
    status,
    incidentDate,
    incidentLocation,
    incidentType
  } = req.body;

  // Verify ownership
  const existingCase = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);

  if (!existingCase) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  db.prepare(`
    UPDATE cases SET
      title = COALESCE(?, title),
      case_number = COALESCE(?, case_number),
      description = COALESCE(?, description),
      status = COALESCE(?, status),
      incident_date = COALESCE(?, incident_date),
      incident_location = COALESCE(?, incident_location),
      incident_type = COALESCE(?, incident_type),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    title,
    caseNumber,
    description,
    status,
    incidentDate,
    incidentLocation,
    incidentType,
    req.params.id
  );

  const updatedCase = db.prepare('SELECT * FROM cases WHERE id = ?').get(req.params.id);
  res.json({ case: updatedCase });
});

// Delete case
router.delete('/:id', authenticateToken, (req, res) => {
  // Verify ownership
  const existingCase = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);

  if (!existingCase) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  // Delete case (cascades to messages, attachments, timeline)
  db.prepare('DELETE FROM cases WHERE id = ?').run(req.params.id);

  res.json({ message: 'Case deleted successfully' });
});

module.exports = router;
