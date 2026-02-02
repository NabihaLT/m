const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../models/database');
const { authenticateToken } = require('../middleware/auth');
const { transcribeAudio } = require('../services/whisper');
const { createTimelineEntry } = require('../services/timeline');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4',
      'video/mp4', 'video/webm',
      'application/pdf'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed`));
    }
  }
});

// Upload attachment
router.post('/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const { caseId, messageId, description } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: { message: 'No file uploaded' } });
    }

    if (!caseId) {
      return res.status(400).json({ error: { message: 'Case ID is required' } });
    }

    // Verify case access
    const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(caseId, req.user.id);

    if (!caseData) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: { message: 'Case not found' } });
    }

    // If no messageId provided, create a new message for this attachment
    let actualMessageId = messageId;
    if (!actualMessageId) {
      actualMessageId = uuidv4();
      const messageType = req.file.mimetype.startsWith('audio/') ? 'voice' :
                         req.file.mimetype.startsWith('image/') ? 'image' :
                         req.file.mimetype.startsWith('video/') ? 'video' : 'file';

      db.prepare(`
        INSERT INTO messages (id, case_id, user_id, content, message_type, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        actualMessageId,
        caseId,
        req.user.id,
        description || `Uploaded ${messageType}`,
        messageType,
        new Date().toISOString()
      );
    }

    // Determine file type category
    const fileType = req.file.mimetype.startsWith('audio/') ? 'audio' :
                     req.file.mimetype.startsWith('image/') ? 'image' :
                     req.file.mimetype.startsWith('video/') ? 'video' : 'document';

    const attachmentId = uuidv4();
    const relativePath = `/uploads/${req.file.filename}`;

    // Process audio files with Whisper
    let transcription = null;
    if (fileType === 'audio') {
      try {
        transcription = await transcribeAudio(req.file.path);
      } catch (err) {
        console.error('Transcription failed:', err.message);
        // Continue without transcription
      }
    }

    db.prepare(`
      INSERT INTO attachments (id, message_id, case_id, file_name, file_path, file_type, file_size, mime_type, transcription, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      attachmentId,
      actualMessageId,
      caseId,
      req.file.originalname,
      relativePath,
      fileType,
      req.file.size,
      req.file.mimetype,
      transcription,
      description || null
    );

    // Update case timestamp
    db.prepare('UPDATE cases SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(caseId);

    // Create timeline entry for the attachment
    createTimelineEntry({
      caseId,
      entryType: `attachment_${fileType}`,
      referenceId: attachmentId,
      timestamp: new Date().toISOString(),
      summary: transcription || description || `${fileType} uploaded: ${req.file.originalname}`
    });

    // Update message content if transcription available
    if (transcription) {
      db.prepare('UPDATE messages SET content = ? WHERE id = ?').run(
        transcription,
        actualMessageId
      );
    }

    const attachment = db.prepare('SELECT * FROM attachments WHERE id = ?').get(attachmentId);

    res.status(201).json({ attachment });
  } catch (error) {
    console.error('Upload error:', error);
    // Clean up file if it was uploaded
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: { message: error.message } });
  }
});

// Get attachments for a case
router.get('/case/:caseId', authenticateToken, (req, res) => {
  // Verify case access
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.caseId, req.user.id);

  if (!caseData) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  const attachments = db.prepare(`
    SELECT a.*, m.source_tag
    FROM attachments a
    LEFT JOIN messages m ON a.message_id = m.id
    WHERE a.case_id = ?
    ORDER BY a.timestamp DESC
  `).all(req.params.caseId);

  res.json({ attachments });
});

// Get single attachment
router.get('/:id', authenticateToken, (req, res) => {
  const attachment = db.prepare(`
    SELECT a.*, c.user_id as case_owner_id
    FROM attachments a
    JOIN cases c ON a.case_id = c.id
    WHERE a.id = ?
  `).get(req.params.id);

  if (!attachment || attachment.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Attachment not found' } });
  }

  res.json({ attachment });
});

// Update attachment description
router.put('/:id', authenticateToken, (req, res) => {
  const { description } = req.body;

  const attachment = db.prepare(`
    SELECT a.*, c.user_id as case_owner_id
    FROM attachments a
    JOIN cases c ON a.case_id = c.id
    WHERE a.id = ?
  `).get(req.params.id);

  if (!attachment || attachment.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Attachment not found' } });
  }

  db.prepare('UPDATE attachments SET description = ? WHERE id = ?').run(description, req.params.id);

  const updatedAttachment = db.prepare('SELECT * FROM attachments WHERE id = ?').get(req.params.id);

  res.json({ attachment: updatedAttachment });
});

// Delete attachment
router.delete('/:id', authenticateToken, (req, res) => {
  const attachment = db.prepare(`
    SELECT a.*, c.user_id as case_owner_id
    FROM attachments a
    JOIN cases c ON a.case_id = c.id
    WHERE a.id = ?
  `).get(req.params.id);

  if (!attachment || attachment.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Attachment not found' } });
  }

  // Delete file from disk
  const filePath = path.join(__dirname, '../..', attachment.file_path);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  // Delete from database
  db.prepare('DELETE FROM attachments WHERE id = ?').run(req.params.id);

  // Delete timeline entry
  db.prepare('DELETE FROM timeline_entries WHERE reference_id = ?').run(req.params.id);

  res.json({ message: 'Attachment deleted successfully' });
});

module.exports = router;
