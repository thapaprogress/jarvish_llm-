const OpenAI = require('openai');

async function transcribeAudio(buffer, mimeType) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OpenAI API key not configured. Add it in API Settings first.');

  const openai = new OpenAI({ apiKey });

  const ext = mimeType.includes('mp4') ? 'mp4'
    : mimeType.includes('ogg') ? 'ogg'
    : 'webm';

  const file = new File([buffer], `audio.${ext}`, { type: mimeType });

  const response = await openai.audio.transcriptions.create({
    file,
    model: 'whisper-1',
    language: 'en',
  });

  return response.text;
}

module.exports = { transcribeAudio };
