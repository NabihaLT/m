const express = require('express');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../models/database');
const { authenticateToken } = require('../middleware/auth');
const { generateSwedishPoliceReport } = require('../services/reportGenerator');

const router = express.Router();

// Generate report for a case
router.post('/generate/:caseId', authenticateToken, async (req, res) => {
  try {
    const { reportType = 'full' } = req.body;

    // Verify case access
    const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.caseId, req.user.id);

    if (!caseData) {
      return res.status(404).json({ error: { message: 'Case not found' } });
    }

    // Get all case data
    const messages = db.prepare(`
      SELECT m.*, st.name as source_tag_name
      FROM messages m
      LEFT JOIN source_tags st ON m.source_tag = st.id
      WHERE m.case_id = ?
      ORDER BY m.timestamp ASC
    `).all(req.params.caseId);

    const attachments = db.prepare(`
      SELECT a.*, m.source_tag, st.name as source_tag_name
      FROM attachments a
      LEFT JOIN messages m ON a.message_id = m.id
      LEFT JOIN source_tags st ON m.source_tag = st.id
      WHERE a.case_id = ?
      ORDER BY a.timestamp ASC
    `).all(req.params.caseId);

    const timeline = db.prepare(`
      SELECT te.*, st.name as source_tag_name
      FROM timeline_entries te
      LEFT JOIN source_tags st ON te.source_tag = st.id
      WHERE te.case_id = ?
      ORDER BY te.timestamp ASC
    `).all(req.params.caseId);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

    // Generate report
    const reportId = uuidv4();
    const fileName = `report-${caseData.case_number}-${Date.now()}.pdf`;
    const reportsDir = path.join(__dirname, '../../reports');

    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const filePath = path.join(reportsDir, fileName);
    const relativePath = `/reports/${fileName}`;

    await generateSwedishPoliceReport({
      filePath,
      caseData,
      messages,
      attachments,
      timeline,
      user,
      reportType
    });

    // Save report record
    db.prepare(`
      INSERT INTO reports (id, case_id, user_id, report_type, file_path)
      VALUES (?, ?, ?, ?, ?)
    `).run(reportId, req.params.caseId, req.user.id, reportType, relativePath);

    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId);

    res.status(201).json({
      report,
      downloadUrl: relativePath
    });
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ error: { message: error.message } });
  }
});

// Get all reports for a case
router.get('/case/:caseId', authenticateToken, (req, res) => {
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.caseId, req.user.id);

  if (!caseData) {
    return res.status(404).json({ error: { message: 'Case not found' } });
  }

  const reports = db.prepare(`
    SELECT * FROM reports
    WHERE case_id = ?
    ORDER BY generated_at DESC
  `).all(req.params.caseId);

  res.json({ reports });
});

// Download report
router.get('/download/:id', authenticateToken, (req, res) => {
  const report = db.prepare(`
    SELECT r.*, c.user_id as case_owner_id, c.case_number
    FROM reports r
    JOIN cases c ON r.case_id = c.id
    WHERE r.id = ?
  `).get(req.params.id);

  if (!report || report.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Report not found' } });
  }

  const filePath = path.join(__dirname, '../..', report.file_path);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: { message: 'Report file not found' } });
  }

  res.download(filePath, `police-report-${report.case_number}.pdf`);
});

// Delete report
router.delete('/:id', authenticateToken, (req, res) => {
  const report = db.prepare(`
    SELECT r.*, c.user_id as case_owner_id
    FROM reports r
    JOIN cases c ON r.case_id = c.id
    WHERE r.id = ?
  `).get(req.params.id);

  if (!report || report.case_owner_id !== req.user.id) {
    return res.status(404).json({ error: { message: 'Report not found' } });
  }

  // Delete file
  const filePath = path.join(__dirname, '../..', report.file_path);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  // Delete record
  db.prepare('DELETE FROM reports WHERE id = ?').run(req.params.id);

  res.json({ message: 'Report deleted successfully' });
});

module.exports = router;
