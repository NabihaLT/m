const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const { getFormattedTimeline } = require('./timeline');

/**
 * Generate Swedish Police Report PDF
 * Mimics the Swedish police report format (Polisrapport)
 */
async function generateSwedishPoliceReport({
  filePath,
  caseData,
  messages,
  attachments,
  timeline,
  user,
  reportType = 'full'
}) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 50, right: 50 },
        info: {
          Title: `Polisrapport - ${caseData.case_number}`,
          Author: user.name,
          Subject: caseData.title,
          Creator: 'Police Chatbot Assistant'
        }
      });

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header - Swedish Police Logo placeholder and title
      doc.fontSize(10).fillColor('#666666');
      doc.text('POLISMYNDIGHETEN', 50, 50, { align: 'left' });
      doc.text('Polisrapport', 50, 62, { align: 'left' });

      doc.fontSize(8).fillColor('#999999');
      doc.text(`Genererad: ${new Date().toLocaleString('sv-SE')}`, 400, 50, { align: 'right' });

      // Horizontal line
      doc.moveTo(50, 85).lineTo(545, 85).strokeColor('#cccccc').stroke();

      // Case Information Section
      doc.moveDown(2);
      doc.fontSize(14).fillColor('#000000').font('Helvetica-Bold');
      doc.text('ARENDEINFORMATION', 50, 100);

      doc.fontSize(10).font('Helvetica');
      let yPos = 125;

      const caseInfo = [
        ['Arendenummer:', caseData.case_number || '-'],
        ['Rubrik:', caseData.title || '-'],
        ['Arendetyp:', translateIncidentType(caseData.incident_type) || '-'],
        ['Status:', translateStatus(caseData.status) || '-'],
        ['Handelsedatum:', formatSwedishDate(caseData.incident_date) || '-'],
        ['Plats:', caseData.incident_location || '-'],
        ['Skapad:', formatSwedishDate(caseData.created_at)],
        ['Senast uppdaterad:', formatSwedishDate(caseData.updated_at)]
      ];

      caseInfo.forEach(([label, value]) => {
        doc.font('Helvetica-Bold').text(label, 50, yPos, { continued: true, width: 150 });
        doc.font('Helvetica').text(` ${value}`, { width: 350 });
        yPos += 18;
      });

      // Officer Information
      doc.moveTo(50, yPos + 10).lineTo(545, yPos + 10).strokeColor('#cccccc').stroke();
      yPos += 25;

      doc.fontSize(14).font('Helvetica-Bold');
      doc.text('RAPPORTERANDE TJANSTEMAN', 50, yPos);
      yPos += 25;

      doc.fontSize(10).font('Helvetica');
      const officerInfo = [
        ['Namn:', user.name || '-'],
        ['Tjanstgringsnummer:', user.badge_number || '-'],
        ['Avdelning:', user.department || '-'],
        ['E-post:', user.email || '-']
      ];

      officerInfo.forEach(([label, value]) => {
        doc.font('Helvetica-Bold').text(label, 50, yPos, { continued: true, width: 150 });
        doc.font('Helvetica').text(` ${value}`, { width: 350 });
        yPos += 18;
      });

      // Description Section
      if (caseData.description) {
        doc.moveTo(50, yPos + 10).lineTo(545, yPos + 10).strokeColor('#cccccc').stroke();
        yPos += 25;

        doc.fontSize(14).font('Helvetica-Bold');
        doc.text('ARENDEBESKRIVNING', 50, yPos);
        yPos += 25;

        doc.fontSize(10).font('Helvetica');
        doc.text(caseData.description, 50, yPos, { width: 495, align: 'justify' });
        yPos = doc.y + 20;
      }

      // Check if we need a new page
      if (yPos > 700) {
        doc.addPage();
        yPos = 50;
      }

      // Timeline/Chronology Section
      doc.moveTo(50, yPos).lineTo(545, yPos).strokeColor('#cccccc').stroke();
      yPos += 15;

      doc.fontSize(14).font('Helvetica-Bold');
      doc.text('HANDELSFORLOPP (KRONOLOGI)', 50, yPos);
      yPos += 25;

      const formattedTimeline = getFormattedTimeline(caseData.id);

      if (formattedTimeline.length === 0) {
        doc.fontSize(10).font('Helvetica-Oblique').fillColor('#666666');
        doc.text('Inga tidslinjeposter registrerade.', 50, yPos);
        yPos += 20;
      } else {
        formattedTimeline.forEach((entry, index) => {
          // Check for page break
          if (yPos > 700) {
            doc.addPage();
            yPos = 50;
          }

          // Timeline entry
          doc.fontSize(9).font('Helvetica-Bold').fillColor('#333333');
          doc.text(`${entry.formattedTimestamp}`, 50, yPos);

          if (entry.source_tag_name) {
            doc.fontSize(8).font('Helvetica').fillColor(entry.source_tag_color || '#666666');
            doc.text(`[${entry.source_tag_name}]`, 180, yPos);
          }

          yPos += 15;

          doc.fontSize(10).font('Helvetica').fillColor('#000000');
          const summaryText = entry.summary || 'Ingen sammanfattning';
          doc.text(summaryText, 60, yPos, { width: 480, align: 'justify' });
          yPos = doc.y + 15;

          // Add separator line between entries
          if (index < formattedTimeline.length - 1) {
            doc.moveTo(60, yPos).lineTo(535, yPos).strokeColor('#eeeeee').stroke();
            yPos += 10;
          }
        });
      }

      // Attachments Summary
      if (attachments && attachments.length > 0) {
        if (yPos > 650) {
          doc.addPage();
          yPos = 50;
        }

        doc.moveTo(50, yPos + 10).lineTo(545, yPos + 10).strokeColor('#cccccc').stroke();
        yPos += 25;

        doc.fontSize(14).font('Helvetica-Bold').fillColor('#000000');
        doc.text('BILAGOR', 50, yPos);
        yPos += 25;

        doc.fontSize(9).font('Helvetica');

        attachments.forEach((att, index) => {
          if (yPos > 750) {
            doc.addPage();
            yPos = 50;
          }

          const typeLabel = translateFileType(att.file_type);
          doc.font('Helvetica-Bold').text(`${index + 1}. ${att.file_name}`, 50, yPos);
          yPos += 14;

          doc.font('Helvetica').fillColor('#666666');
          doc.text(`   Typ: ${typeLabel} | Storlek: ${formatFileSize(att.file_size)} | Datum: ${formatSwedishDate(att.timestamp)}`, 50, yPos);
          yPos += 14;

          if (att.description) {
            doc.text(`   Beskrivning: ${att.description}`, 50, yPos);
            yPos += 14;
          }

          if (att.transcription) {
            doc.fillColor('#333333');
            doc.text(`   Transkription: ${att.transcription.substring(0, 200)}${att.transcription.length > 200 ? '...' : ''}`, 50, yPos, { width: 490 });
            yPos = doc.y + 10;
          }

          doc.fillColor('#000000');
          yPos += 5;
        });
      }

      // Witness/Victim Statements (grouped by source tag)
      const statementsByTag = {};
      messages.forEach(msg => {
        if (msg.source_tag_name) {
          if (!statementsByTag[msg.source_tag_name]) {
            statementsByTag[msg.source_tag_name] = [];
          }
          statementsByTag[msg.source_tag_name].push(msg);
        }
      });

      Object.entries(statementsByTag).forEach(([tagName, tagMessages]) => {
        if (yPos > 650) {
          doc.addPage();
          yPos = 50;
        }

        doc.moveTo(50, yPos + 10).lineTo(545, yPos + 10).strokeColor('#cccccc').stroke();
        yPos += 25;

        doc.fontSize(12).font('Helvetica-Bold').fillColor('#000000');
        doc.text(tagName.toUpperCase(), 50, yPos);
        yPos += 20;

        tagMessages.forEach((msg, index) => {
          if (yPos > 720) {
            doc.addPage();
            yPos = 50;
          }

          doc.fontSize(9).font('Helvetica-Oblique').fillColor('#666666');
          doc.text(formatSwedishDate(msg.timestamp), 50, yPos);
          yPos += 12;

          doc.fontSize(10).font('Helvetica').fillColor('#000000');
          doc.text(msg.content, 50, yPos, { width: 495, align: 'justify' });
          yPos = doc.y + 15;
        });
      });

      // Footer on last page
      const pageCount = doc.bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).fillColor('#999999');
        doc.text(
          `Sida ${i + 1} av ${pageCount} | Polisrapport ${caseData.case_number} | Konfidentiellt`,
          50,
          doc.page.height - 30,
          { align: 'center', width: 495 }
        );
      }

      // Signature area on last page
      doc.switchToPage(pageCount - 1);
      const lastPageY = doc.y > 650 ? 50 : doc.y + 30;

      if (doc.y < 650) {
        doc.moveTo(50, lastPageY + 30).lineTo(545, lastPageY + 30).strokeColor('#cccccc').stroke();

        doc.fontSize(10).font('Helvetica-Bold').fillColor('#000000');
        doc.text('UNDERSKRIFT', 50, lastPageY + 45);

        doc.fontSize(10).font('Helvetica');
        doc.text('Rapporterad av:', 50, lastPageY + 70);
        doc.text('_______________________________', 150, lastPageY + 70);

        doc.text('Datum:', 50, lastPageY + 95);
        doc.text('_______________________________', 150, lastPageY + 95);

        doc.text('Signatur:', 350, lastPageY + 95);
        doc.text('_______________', 410, lastPageY + 95);
      }

      doc.end();

      stream.on('finish', () => {
        resolve(filePath);
      });

      stream.on('error', reject);

    } catch (error) {
      reject(error);
    }
  });
}

// Helper functions
function formatSwedishDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleString('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function translateStatus(status) {
  const translations = {
    'active': 'Aktiv',
    'closed': 'Avslutad',
    'pending': 'Pagaende',
    'archived': 'Arkiverad'
  };
  return translations[status] || status;
}

function translateIncidentType(type) {
  const translations = {
    'theft': 'Stold',
    'assault': 'Misshandel',
    'burglary': 'Inbrott',
    'vandalism': 'Skadegorelse',
    'traffic': 'Trafikbrott',
    'fraud': 'Bedrageri',
    'drugs': 'Narkotikabrott',
    'domestic': 'Familjevald',
    'other': 'Ovrigt'
  };
  return translations[type] || type;
}

function translateFileType(type) {
  const translations = {
    'image': 'Bild',
    'audio': 'Ljudfil',
    'video': 'Video',
    'document': 'Dokument'
  };
  return translations[type] || type;
}

function formatFileSize(bytes) {
  if (!bytes) return '-';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

module.exports = { generateSwedishPoliceReport };
