require('dotenv').config();

const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');

const DEFAULTS = {
  DEEPGRAM_API_KEY: '',
  ANTHROPIC_API_KEY: '',
  GROQ_API_KEY: '',
  OLLAMA_HOST: 'http://localhost:11434',
  OLLAMA_MODEL: 'qwen3.5',
  PORT: '8081',
};

Object.entries(DEFAULTS).forEach(([key, val]) => {
  if (!process.env[key]) process.env[key] = val;
});

const { initWebSocket } = require('./websocket');

const app = express();
const PORT = process.env.PORT || 8081;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.raw({ type: 'application/octet-stream', limit: '10mb' }));

const uploadRouter = require('./routes/upload');
const modelsRouter = require('./routes/models');
const sessionsRouter = require('./routes/sessions');

app.use('/api/upload', uploadRouter);
app.use('/api/models', modelsRouter);
app.use('/api/sessions', sessionsRouter);

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '2.0.0',
    timestamp: Date.now(),
    ollama: process.env.OLLAMA_HOST || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'llama3',
    tts: 'deepgram-aura-2',
    providers: {
      groq: !!process.env.GROQ_API_KEY,
      claude: !!process.env.ANTHROPIC_API_KEY,
      deepgram: !!process.env.DEEPGRAM_API_KEY,
    },
  });
});

app.get('/api', (_req, res) => {
  res.json({
    name: 'Jarvis v2 — AI Interview Assistant',
    version: '2.0.0',
    endpoints: {
      health: '/health',
      models: '/api/models',
      upload: '/api/upload',
      sessions: '/api/sessions',
      websocket: `ws://localhost:${PORT}`,
    },
    providers: {
      ollama: process.env.OLLAMA_MODEL || 'llama3',
      groq: !!process.env.GROQ_API_KEY,
      claude: !!process.env.ANTHROPIC_API_KEY,
      openai: !!process.env.OPENAI_API_KEY,
    },
    tts: 'deepgram-aura-2',
  });
});

const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendDist));

app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

const server = http.createServer(app);
initWebSocket(server);

server.listen(PORT, () => {
  console.log(`\n  Jarvis v2 — AI Interview Assistant`);
  console.log(`  HTTP:      http://localhost:${PORT}`);
  console.log(`  WebSocket: ws://localhost:${PORT}`);
  console.log(`  Health:    http://localhost:${PORT}/health\n`);
});