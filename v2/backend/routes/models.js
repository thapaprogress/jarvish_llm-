const express = require('express');
const router = express.Router();
const { AVAILABLE_VOICES } = require('../services/ttsService');

router.get('/', (req, res) => {
  res.json({
    ollama: process.env.OLLAMA_MODEL || 'llama3',
    claude: !!process.env.ANTHROPIC_API_KEY,
    openai: !!process.env.OPENAI_API_KEY,
    groq: !!process.env.GROQ_API_KEY,
    deepgram: !!(process.env.DEEPGRAM_API_KEY && process.env.DEEPGRAM_API_KEY !== 'your_deepgram_api_key_here'),
    tts: 'deepgram-aura-2',
    voices: AVAILABLE_VOICES,
  });
});

router.post('/', (req, res) => {
  const { provider, apiKey, model } = req.body;
  if (provider === 'claude') {
    process.env.ANTHROPIC_API_KEY = apiKey;
  } else if (provider === 'openai') {
    process.env.OPENAI_API_KEY = apiKey;
  } else if (provider === 'groq') {
    process.env.GROQ_API_KEY = apiKey;
  } else if (provider === 'ollama') {
    if (model) process.env.OLLAMA_MODEL = model;
  }
  res.json({ success: true, message: `${provider} configuration updated` });
});

module.exports = router;
