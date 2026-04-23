const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const dgKey = process.env.DEEPGRAM_API_KEY;
  res.json({
    ollama:   process.env.OLLAMA_MODEL || 'llama3',
    claude:   !!process.env.ANTHROPIC_API_KEY,
    openai:   !!process.env.OPENAI_API_KEY,
    groq:     !!process.env.GROQ_API_KEY,
    deepgram: !!dgKey && dgKey !== 'your_deepgram_api_key_here',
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
  } else if (provider === 'deepgram') {
    process.env.DEEPGRAM_API_KEY = apiKey;
  } else if (provider === 'ollama') {
    if (model) process.env.OLLAMA_MODEL = model;
  }
  res.json({ success: true, message: `${provider} configuration updated` });
});

module.exports = router;
