const express = require('express');
const router = express.Router();
const memory = require('../services/memoryService');

// List recent sessions
router.get('/', (_req, res) => {
  res.json({ sessions: memory.listSessions() });
});

// Get a single session with full transcript
router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const sess = memory.getSession(id);
  if (!sess) return res.status(404).json({ error: 'Session not found' });
  res.json({ session: sess });
});

// Delete a session
router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  memory.deleteSession(id);
  res.json({ success: true });
});

module.exports = router;
