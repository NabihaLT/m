const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/police_chatbot.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
function initializeDatabase() {
  db.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      avatar_url TEXT,
      provider TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      badge_number TEXT,
      department TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Cases table
    CREATE TABLE IF NOT EXISTS cases (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      case_number TEXT,
      description TEXT,
      status TEXT DEFAULT 'active',
      incident_date DATETIME,
      incident_location TEXT,
      incident_type TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Messages table
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      message_type TEXT DEFAULT 'text',
      source_tag TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      metadata TEXT,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Attachments table
    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL,
      case_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER,
      mime_type TEXT,
      transcription TEXT,
      description TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    );

    -- Timeline entries table (auto-generated from messages and attachments)
    CREATE TABLE IF NOT EXISTS timeline_entries (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL,
      entry_type TEXT NOT NULL,
      reference_id TEXT NOT NULL,
      timestamp DATETIME NOT NULL,
      summary TEXT,
      source_tag TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    );

    -- Source tags reference table
    CREATE TABLE IF NOT EXISTS source_tags (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      color TEXT
    );

    -- Reports table
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      report_type TEXT NOT NULL,
      file_path TEXT,
      generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Insert default source tags
    INSERT OR IGNORE INTO source_tags (id, name, description, color) VALUES
      ('tag_officer', 'Officer Observed', 'Information observed directly by the officer', '#3B82F6'),
      ('tag_witness', 'Witness Statement', 'Information provided by a witness', '#10B981'),
      ('tag_victim', 'Victim Statement', 'Information provided by the victim', '#F59E0B'),
      ('tag_suspect', 'Suspect Statement', 'Information provided by the suspect', '#EF4444'),
      ('tag_evidence', 'Physical Evidence', 'Information derived from physical evidence', '#8B5CF6'),
      ('tag_document', 'Document/Record', 'Information from official documents or records', '#6366F1'),
      ('tag_media', 'Media/Recording', 'Information from audio/video recordings', '#EC4899'),
      ('tag_other', 'Other Source', 'Information from other sources', '#6B7280');

    -- Create indexes for better query performance
    CREATE INDEX IF NOT EXISTS idx_cases_user_id ON cases(user_id);
    CREATE INDEX IF NOT EXISTS idx_messages_case_id ON messages(case_id);
    CREATE INDEX IF NOT EXISTS idx_attachments_case_id ON attachments(case_id);
    CREATE INDEX IF NOT EXISTS idx_timeline_case_id ON timeline_entries(case_id);
  `);

  console.log('Database initialized successfully');
}

module.exports = { db, initializeDatabase };
