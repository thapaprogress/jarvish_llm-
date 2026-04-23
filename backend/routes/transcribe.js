const express = require('express');
const router = express.Router();
const multer = require('multer');
const { transcribeAudio } = require('../services/whisperService');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

router.post('/', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No audio file provided' });

  try {
    const mimeType = req.file.mimetype || 'audio/webm';
    const text = await transcribeAudio(req.file.buffer, mimeType);
    res.json({ success: true, text });
  } catch (err) {
    console.error('[Transcribe] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
