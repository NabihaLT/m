const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../models/database');
const { authenticateToken } = require('../middleware/auth');
const { createTimelineEntry } = require('../services/timeline');

const router = express.Router();

// Get all messages for a case
router.get('/case/:caseId', authenticateToken, (req, res) => {
  // Verify case access
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.caseId, req.user.id);

  if (!caseData) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  const messages = db.prepare(`
    SELECT m.*,
           (SELECT json_group_array(json_object(
             'id', a.id,
             'fileName', a.file_name,
             'filePath', a.file_path,
             'fileType', a.file_type,
             'mimeType', a.mime_type,
             'transcription', a.transcription,
             'description', a.description
           )) FROM attachments a WHERE a.message_id = m.id) as attachments
    FROM messages m
    WHERE m.case_id = ?
    ORDER BY m.timestamp ASC
  `).all(req.params.caseId);

  // Parse attachments JSON
  const messagesWithAttachments = messages.map(m => ({
    ...m,
    attachments: JSON.parse(m.attachments || '[]').filter(a => a.id !== null),
    metadata: m.metadata ? JSON.parse(m.metadata) : null
  }));

  res.json({ messages: messagesWithAttachments });
});

// Get single message
router.get('/:id', authenticateToken, (req, res) => {
  const message = db.prepare(`
    SELECT m.*, c.user_id as case_owner_id
    FROM messages m
    JOIN cases c ON m.case_id = c.id
    WHERE m.id = ?
  `).get(req.params.id);

  if (!message || message.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Message not found' } });
  }

  // Get attachments
  const attachments = db.prepare('SELECT * FROM attachments WHERE message_id = ?').all(message.id);

  res.json({
    message: {
      ...message,
      attachments,
      metadata: message.metadata ? JSON.parse(message.metadata) : null
    }
  });
});

// Create new message
router.post('/', authenticateToken, (req, res) => {
  const {
    caseId,
    content,
    messageType = 'text',
    sourceTag,
    timestamp,
    metadata
  } = req.body;

  if (!caseId || !content) {
    return res.status(400).json({ error: { message: 'Case ID and content are required' } });
  }

  // Verify case access
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(caseId, req.user.id);

  if (!caseData) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  const messageId = uuidv4();
  const messageTimestamp = timestamp || new Date().toISOString();

  db.prepare(`
    INSERT INTO messages (id, case_id, user_id, content, message_type, source_tag, timestamp, metadata)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    messageId,
    caseId,
    req.user.id,
    content,
    messageType,
    sourceTag || null,
    messageTimestamp,
    metadata ? JSON.stringify(metadata) : null
  );

  // Update case timestamp
  db.prepare('UPDATE cases SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(caseId);

  // Create timeline entry
  createTimelineEntry({
    caseId,
    entryType: messageType,
    referenceId: messageId,
    timestamp: messageTimestamp,
    summary: content.substring(0, 200),
    sourceTag
  });

  const newMessage = db.prepare('SELECT * FROM messages WHERE id = ?').get(messageId);

  res.status(201).json({
    message: {
      ...newMessage,
      attachments: [],
      metadata: newMessage.metadata ? JSON.parse(newMessage.metadata) : null
    }
  });
});

// Update message
router.put('/:id', authenticateToken, (req, res) => {
  const { content, sourceTag, metadata } = req.body;

  // Verify ownership
  const message = db.prepare(`
    SELECT m.*, c.user_id as case_owner_id
    FROM messages m
    JOIN cases c ON m.case_id = c.id
    WHERE m.id = ?
  `).get(req.params.id);

  if (!message || message.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Message not found' } });
  }

  db.prepare(`
    UPDATE messages SET
      content = COALESCE(?, content),
      source_tag = COALESCE(?, source_tag),
      metadata = COALESCE(?, metadata)
    WHERE id = ?
  `).run(
    content,
    sourceTag,
    metadata ? JSON.stringify(metadata) : null,
    req.params.id
  );

  // Update timeline entry if exists
  if (content || sourceTag) {
    db.prepare(`
      UPDATE timeline_entries SET
        summary = COALESCE(?, summary),
        source_tag = COALESCE(?, source_tag)
      WHERE reference_id = ?
    `).run(content?.substring(0, 200), sourceTag, req.params.id);
  }

  const updatedMessage = db.prepare('SELECT * FROM messages WHERE id = ?').get(req.params.id);
  const attachments = db.prepare('SELECT * FROM attachments WHERE message_id = ?').all(req.params.id);

  res.json({
    message: {
      ...updatedMessage,
      attachments,
      metadata: updatedMessage.metadata ? JSON.parse(updatedMessage.metadata) : null
    }
  });
});

// Delete message
router.delete('/:id', authenticateToken, (req, res) => {
  // Verify ownership
  const message = db.prepare(`
    SELECT m.*, c.user_id as case_owner_id
    FROM messages m
    JOIN cases c ON m.case_id = c.id
    WHERE m.id = ?
  `).get(req.params.id);

  if (!message || message.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Message not found' } });
  }

  // Delete message (cascades to attachments)
  db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);

  // Delete associated timeline entry
  db.prepare('DELETE FROM timeline_entries WHERE reference_id = ?').run(req.params.id);

  res.json({ message: 'Message deleted successfully' });
});

module.exports = router;
