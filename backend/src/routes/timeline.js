const express = require('express');
const { db } = require('../models/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get timeline for a case
router.get('/case/:caseId', authenticateToken, (req, res) => {
  // Verify case access
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.caseId, req.user.id);

  if (!caseData) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  const { sourceTag, entryType, startDate, endDate } = req.query;

  let query = `
    SELECT te.*,
           CASE
             WHEN te.entry_type IN ('text', 'voice', 'image', 'video', 'file') THEN
               (SELECT json_object(
                 'id', m.id,
                 'content', m.content,
                 'messageType', m.message_type,
                 'attachments', (SELECT json_group_array(json_object(
                   'id', a.id,
                   'fileName', a.file_name,
                   'filePath', a.file_path,
                   'fileType', a.file_type,
                   'transcription', a.transcription
                 )) FROM attachments a WHERE a.message_id = m.id)
               ) FROM messages m WHERE m.id = te.reference_id)
             WHEN te.entry_type LIKE 'attachment_%' THEN
               (SELECT json_object(
                 'id', a.id,
                 'fileName', a.file_name,
                 'filePath', a.file_path,
                 'fileType', a.file_type,
                 'transcription', a.transcription,
                 'description', a.description
               ) FROM attachments a WHERE a.id = te.reference_id)
             ELSE NULL
           END as reference_data,
           st.name as source_tag_name,
           st.color as source_tag_color
    FROM timeline_entries te
    LEFT JOIN source_tags st ON te.source_tag = st.id
    WHERE te.case_id = ?
  `;

  const params = [req.params.caseId];

  if (sourceTag) {
    query += ' AND te.source_tag = ?';
    params.push(sourceTag);
  }

  if (entryType) {
    query += ' AND te.entry_type = ?';
    params.push(entryType);
  }

  if (startDate) {
    query += ' AND te.timestamp >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND te.timestamp <= ?';
    params.push(endDate);
  }

  query += ' ORDER BY te.timestamp ASC';

  const entries = db.prepare(query).all(...params);

  // Parse JSON fields
  const timelineEntries = entries.map(entry => ({
    ...entry,
    referenceData: entry.reference_data ? JSON.parse(entry.reference_data) : null
  }));

  res.json({ timeline: timelineEntries });
});

// Get timeline summary/stats
router.get('/case/:caseId/summary', authenticateToken, (req, res) => {
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.caseId, req.user.id);

  if (!caseData) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  // Get counts by entry type
  const typeCounts = db.prepare(`
    SELECT entry_type, COUNT(*) as count
    FROM timeline_entries
    WHERE case_id = ?
    GROUP BY entry_type
  `).all(req.params.caseId);

  // Get counts by source tag
  const tagCounts = db.prepare(`
    SELECT te.source_tag, st.name, st.color, COUNT(*) as count
    FROM timeline_entries te
    LEFT JOIN source_tags st ON te.source_tag = st.id
    WHERE te.case_id = ?
    GROUP BY te.source_tag
  `).all(req.params.caseId);

  // Get date range
  const dateRange = db.prepare(`
    SELECT MIN(timestamp) as earliest, MAX(timestamp) as latest
    FROM timeline_entries
    WHERE case_id = ?
  `).get(req.params.caseId);

  res.json({
    summary: {
      totalEntries: typeCounts.reduce((sum, t) => sum + t.count, 0),
      byType: typeCounts,
      bySourceTag: tagCounts,
      dateRange
    }
  });
});

// Update timeline entry source tag
router.put('/:id/source-tag', authenticateToken, (req, res) => {
  const { sourceTag } = req.body;

  const entry = db.prepare(`
    SELECT te.*, c.user_id as case_owner_id
    FROM timeline_entries te
    JOIN cases c ON te.case_id = c.id
    WHERE te.id = ?
  `).get(req.params.id);

  if (!entry || entry.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Timeline entry not found' } });
  }

  db.prepare('UPDATE timeline_entries SET source_tag = ? WHERE id = ?').run(sourceTag, req.params.id);

  // Also update the source message if it exists
  if (['text', 'voice', 'image', 'video', 'file'].includes(entry.entry_type)) {
    db.prepare('UPDATE messages SET source_tag = ? WHERE id = ?').run(sourceTag, entry.reference_id);
  }

  const updatedEntry = db.prepare(`
    SELECT te.*, st.name as source_tag_name, st.color as source_tag_color
    FROM timeline_entries te
    LEFT JOIN source_tags st ON te.source_tag = st.id
    WHERE te.id = ?
  `).get(req.params.id);

  res.json({ entry: updatedEntry });
});

module.exports = router;
