const { v4: uuidv4 } = require('uuid');
const { db } = require('../models/database');

/**
 * Create a new timeline entry
 * @param {object} params - Timeline entry parameters
 */
function createTimelineEntry({
  caseId,
  entryType,
  referenceId,
  timestamp,
  summary,
  sourceTag
}) {
  const entryId = uuidv4();

  db.prepare(`
    INSERT INTO timeline_entries (id, case_id, entry_type, reference_id, timestamp, summary, source_tag)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    entryId,
    caseId,
    entryType,
    referenceId,
    timestamp,
    summary,
    sourceTag || null
  );

  return entryId;
}

/**
 * Build timeline from existing messages and attachments
 * @param {string} caseId - Case ID to rebuild timeline for
 */
function rebuildTimeline(caseId) {
  // Clear existing timeline entries for the case
  db.prepare('DELETE FROM timeline_entries WHERE case_id = ?').run(caseId);

  // Get all messages
  const messages = db.prepare(`
    SELECT * FROM messages WHERE case_id = ? ORDER BY timestamp ASC
  `).all(caseId);

  // Create timeline entries for messages
  messages.forEach(message => {
    createTimelineEntry({
      caseId,
      entryType: message.message_type,
      referenceId: message.id,
      timestamp: message.timestamp,
      summary: message.content.substring(0, 200),
      sourceTag: message.source_tag
    });
  });

  // Get standalone attachments (not already associated with messages)
  const attachments = db.prepare(`
    SELECT a.* FROM attachments a
    LEFT JOIN timeline_entries te ON te.reference_id = a.id
    WHERE a.case_id = ? AND te.id IS NULL
    ORDER BY a.timestamp ASC
  `).all(caseId);

  // Create timeline entries for standalone attachments
  attachments.forEach(attachment => {
    createTimelineEntry({
      caseId,
      entryType: `attachment_${attachment.file_type}`,
      referenceId: attachment.id,
      timestamp: attachment.timestamp,
      summary: attachment.transcription || attachment.description || `${attachment.file_type} uploaded`
    });
  });

  return true;
}

/**
 * Get formatted timeline for export
 * @param {string} caseId - Case ID
 * @returns {Array} - Formatted timeline entries
 */
function getFormattedTimeline(caseId) {
  const entries = db.prepare(`
    SELECT te.*, st.name as source_tag_name, st.color as source_tag_color
    FROM timeline_entries te
    LEFT JOIN source_tags st ON te.source_tag = st.id
    WHERE te.case_id = ?
    ORDER BY te.timestamp ASC
  `).all(caseId);

  return entries.map(entry => {
    let details = null;

    if (['text', 'voice', 'image', 'video', 'file'].includes(entry.entry_type)) {
      const message = db.prepare('SELECT * FROM messages WHERE id = ?').get(entry.reference_id);
      const attachments = db.prepare('SELECT * FROM attachments WHERE message_id = ?').all(entry.reference_id);
      details = { message, attachments };
    } else if (entry.entry_type.startsWith('attachment_')) {
      const attachment = db.prepare('SELECT * FROM attachments WHERE id = ?').get(entry.reference_id);
      details = { attachment };
    }

    return {
      ...entry,
      details,
      formattedTimestamp: new Date(entry.timestamp).toLocaleString('sv-SE', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
  });
}

module.exports = { createTimelineEntry, rebuildTimeline, getFormattedTimeline };
