const OpenAI = require('openai');
const fs = require('fs');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Transcribe audio file using OpenAI Whisper API
 * @param {string} filePath - Path to the audio file
 * @param {string} language - Language code (default: 'sv' for Swedish)
 * @returns {Promise<string>} - Transcribed text
 */
async function transcribeAudio(filePath, language = 'sv') {
  if (!process.env.OPENAI_API_KEY) {
    console.warn('OpenAI API key not configured, skipping transcription');
    return null;
  }

  try {
    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: 'whisper-1',
      language: language,
      response_format: 'text'
    });

    return transcription;
  } catch (error) {
    console.error('Whisper transcription error:', error.message);
    throw error;
  }
}

/**
 * Transcribe audio with timestamps
 * @param {string} filePath - Path to the audio file
 * @param {string} language - Language code
 * @returns {Promise<object>} - Transcription with segments
 */
async function transcribeAudioWithTimestamps(filePath, language = 'sv') {
  if (!process.env.OPENAI_API_KEY) {
    console.warn('OpenAI API key not configured, skipping transcription');
    return null;
  }

  try {
    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: 'whisper-1',
      language: language,
      response_format: 'verbose_json',
      timestamp_granularities: ['segment']
    });

    return {
      text: transcription.text,
      segments: transcription.segments,
      language: transcription.language,
      duration: transcription.duration
    };
  } catch (error) {
    console.error('Whisper transcription error:', error.message);
    throw error;
  }
}

module.exports = { transcribeAudio, transcribeAudioWithTimestamps };
