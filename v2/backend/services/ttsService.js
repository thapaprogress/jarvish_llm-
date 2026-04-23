global.WebSocket = require('ws');

const { createClient } = require('@deepgram/sdk');

let currentStream = null;
let shouldStop = false;

function cleanTextForTTS(text) {
  let clean = text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '')
    .replace(/^[\s]*[-*+][\s]+/gm, '')
    .replace(/^[\s]*\d+\.[\s]+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/---+/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[|\-_]{3,}/g, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();

  const sentences = clean.match(/[^.!?\n]+[.!?\n]+/g) || [clean];
  const limited = sentences.slice(0, 5).join(' ');
  return limited.length > 500 ? limited.slice(0, 500) : limited;
}

function extractSpokenSummary(text) {
  const firstParagraphBreak = text.indexOf('\n\n');
  if (firstParagraphBreak > 20 && firstParagraphBreak < 600) {
    return cleanTextForTTS(text.slice(0, firstParagraphBreak));
  }

  const sentences = text.match(/[^.!?\n]+[.!?\n]+/g);
  if (sentences && sentences.length > 3) {
    return cleanTextForTTS(sentences.slice(0, 3).join(' '));
  }

  return cleanTextForTTS(text);
}

async function streamTTS(fullText, ws, voiceId = 'aura-2-asteria-en', shouldBargeIn) {
  const DEEPGRAM_KEY = process.env.DEEPGRAM_API_KEY;
  if (!DEEPGRAM_KEY || DEEPGRAM_KEY === 'your_deepgram_api_key_here') {
    console.warn('[TTS] No Deepgram key — skipping TTS');
    return;
  }

  const text = extractSpokenSummary(fullText);
  if (!text || text.length < 5) return;

  shouldStop = false;
  const client = createClient(DEEPGRAM_KEY);

  const response = await client.speak.request(
    { text },
    {
      model: voiceId,
      encoding: 'linear16',
      container: 'none',
      sample_rate: 24000,
    }
  );

  const stream = await response.getStream();
  if (!stream) {
    console.error('[TTS] No stream returned from Deepgram');
    return;
  }

  currentStream = stream;

  try {
    for await (const chunk of stream) {
      if (shouldStop || (shouldBargeIn && shouldBargeIn())) {
        console.log('[TTS] Stopped due to barge-in');
        break;
      }
      if (ws.readyState === 1) {
        ws.send(chunk);
      }
    }
  } catch (err) {
    if (!shouldStop) console.error('[TTS] Stream error:', err.message);
  }

  currentStream = null;
}

function stopTTS() {
  shouldStop = true;
  if (currentStream) {
    try {
      if (typeof currentStream.destroy === 'function') currentStream.destroy();
      else if (typeof currentStream.cancel === 'function') currentStream.cancel();
    } catch { /* ignore */ }
    currentStream = null;
  }
}

const AVAILABLE_VOICES = [
  { id: 'aura-2-asteria-en', name: 'Asteria', gender: 'female' },
  { id: 'aura-2-luna-en', name: 'Luna', gender: 'female' },
  { id: 'aura-2-stella-en', name: 'Stella', gender: 'female' },
  { id: 'aura-2-thalia-en', name: 'Thalia', gender: 'female' },
  { id: 'aura-2-arcas-en', name: 'Arcas', gender: 'male' },
  { id: 'aura-2-orpheus-en', name: 'Orpheus', gender: 'male' },
  { id: 'aura-2-angus-en', name: 'Angus', gender: 'male' },
  { id: 'aura-2-orion-en', name: 'Orion', gender: 'male' },
];

module.exports = { streamTTS, stopTTS, AVAILABLE_VOICES };