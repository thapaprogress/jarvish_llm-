require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const { initWebSocket } = require('./websocket');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Routes
const uploadRouter = require('./routes/upload');
const modelsRouter = require('./routes/models');
const transcribeRouter = require('./routes/transcribe');
const sessionsRouter = require('./routes/sessions');

app.use('/api/upload', uploadRouter);
app.use('/api/models', modelsRouter);
app.use('/api/transcribe', transcribeRouter);
app.use('/api/sessions', sessionsRouter);

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    ollama: process.env.OLLAMA_HOST || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'llama3'
  });
});

const server = http.createServer(app);
initWebSocket(server);

server.listen(PORT, () => {
  console.log(`\n🚀 AI Interview Assistant Backend`);
  console.log(`   HTTP:      http://localhost:${PORT}`);
  console.log(`   WebSocket: ws://localhost:${PORT}`);
  console.log(`   Health:    http://localhost:${PORT}/health\n`);
});
