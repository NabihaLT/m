# Polisassistent - Police Chatbot Assistant

A ChatGPT-like interface for Swedish police officers to document cases through chat messages, voice recordings, and images. The application automatically generates chronological timelines and produces PDF reports in the Swedish police report format.

## Features

- **Chat Interface** - ChatGPT-like interface for documenting case information
- **Voice Recording** - Record voice messages with automatic transcription via OpenAI Whisper
- **Image Upload** - Attach photos and evidence to the case timeline
- **Case Management** - Create, rename, and manage multiple cases
- **Auto-Timeline** - Automatic chronological timeline from all messages and attachments
- **Source Tagging** - Tag information sources (Officer Observed, Witness Statement, etc.)
- **Report Generation** - Generate PDF reports in Swedish police format
- **Authentication** - Google and Microsoft OAuth support (plus demo login)

## Tech Stack

### Backend
- Node.js with Express
- SQLite (via better-sqlite3)
- Passport.js for OAuth
- OpenAI API for Whisper transcription
- PDFKit for report generation

### Frontend
- React 18
- Vite
- Tailwind CSS
- Zustand for state management
- React Router

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── index.js           # Express app entry point
│   │   ├── middleware/
│   │   │   ├── auth.js        # JWT authentication
│   │   │   └── passport.js    # OAuth configuration
│   │   ├── models/
│   │   │   └── database.js    # SQLite schema and connection
│   │   ├── routes/
│   │   │   ├── auth.js        # Authentication routes
│   │   │   ├── cases.js       # Case CRUD operations
│   │   │   ├── messages.js    # Message handling
│   │   │   ├── attachments.js # File uploads
│   │   │   ├── timeline.js    # Timeline queries
│   │   │   ├── reports.js     # Report generation
│   │   │   └── sourceTags.js  # Source tag management
│   │   ├── services/
│   │   │   ├── whisper.js     # OpenAI Whisper integration
│   │   │   ├── timeline.js    # Timeline generation
│   │   │   └── reportGenerator.js # PDF report generation
│   │   └── utils/
│   │       └── initDb.js      # Database initialization
│   ├── uploads/               # Uploaded files
│   ├── reports/               # Generated PDF reports
│   ├── data/                  # SQLite database
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── main.jsx           # React entry point
    │   ├── App.jsx            # Main app component
    │   ├── components/
    │   │   ├── Sidebar.jsx    # Case list sidebar
    │   │   ├── CaseHeader.jsx # Case info header
    │   │   ├── ChatContainer.jsx
    │   │   ├── ChatInput.jsx  # Message input with attachments
    │   │   ├── MessageBubble.jsx
    │   │   ├── VoiceRecorder.jsx
    │   │   ├── WelcomeScreen.jsx
    │   │   └── TimelineEntry.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── AuthCallback.jsx
    │   │   ├── ChatPage.jsx
    │   │   └── TimelinePage.jsx
    │   ├── store/
    │   │   ├── authStore.js   # Auth state (Zustand)
    │   │   ├── caseStore.js   # Cases state
    │   │   └── messageStore.js # Messages state
    │   ├── services/
    │   │   └── api.js         # API client
    │   └── styles/
    │       └── index.css      # Tailwind + custom styles
    ├── index.html
    └── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- OpenAI API key (for voice transcription)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create environment file:
   ```bash
   cp .env.example .env
   ```

4. Configure environment variables in `.env`:
   ```
   PORT=3001
   JWT_SECRET=your-secret-key
   SESSION_SECRET=your-session-secret
   OPENAI_API_KEY=your-openai-api-key

   # Optional: OAuth (for production)
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   MICROSOFT_CLIENT_ID=your-microsoft-client-id
   MICROSOFT_CLIENT_SECRET=your-microsoft-client-secret
   ```

5. Initialize the database:
   ```bash
   npm run init-db
   ```

6. Start the server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open http://localhost:3000 in your browser

## Usage

### Demo Login

For testing purposes, use the demo login with any email address. No OAuth configuration required.

### Creating a Case

1. Click "Nytt arende" (New Case) in the sidebar
2. Enter case details or use quick create
3. Start documenting with chat messages

### Recording Voice

1. Click the microphone icon in the chat input
2. Record your message
3. The audio will be automatically transcribed using Whisper

### Source Tagging

Tag each message with its information source:
- **Officer Observed** - Direct observations
- **Witness Statement** - Information from witnesses
- **Victim Statement** - Information from victims
- **Suspect Statement** - Information from suspects
- **Physical Evidence** - Evidence-based information
- **Document/Record** - Official documents
- **Media/Recording** - Audio/video recordings

### Generating Reports

1. Open a case
2. Click the "Rapport" button in the header
3. A PDF report will be generated in Swedish police format

## API Endpoints

### Authentication
- `POST /api/auth/demo-login` - Demo login
- `GET /api/auth/google` - Google OAuth
- `GET /api/auth/microsoft` - Microsoft OAuth
- `GET /api/auth/me` - Get current user

### Cases
- `GET /api/cases` - List all cases
- `POST /api/cases` - Create new case
- `GET /api/cases/:id` - Get case details
- `PUT /api/cases/:id` - Update case
- `DELETE /api/cases/:id` - Delete case

### Messages
- `GET /api/messages/case/:caseId` - Get messages for case
- `POST /api/messages` - Create message
- `PUT /api/messages/:id` - Update message
- `DELETE /api/messages/:id` - Delete message

### Attachments
- `POST /api/attachments/upload` - Upload file
- `GET /api/attachments/case/:caseId` - Get attachments
- `DELETE /api/attachments/:id` - Delete attachment

### Timeline
- `GET /api/timeline/case/:caseId` - Get timeline
- `GET /api/timeline/case/:caseId/summary` - Get timeline summary

### Reports
- `POST /api/reports/generate/:caseId` - Generate PDF report
- `GET /api/reports/case/:caseId` - List reports
- `GET /api/reports/download/:id` - Download report

## License

This is a prototype for demonstration purposes.
