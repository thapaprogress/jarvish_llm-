const express = require('express');
const router = express.Router();
const multer = require('multer');
const { parseDocument } = require('../services/documentParser');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

router.post('/', upload.single('document'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const text = await parseDocument(req.file);
    res.json({ success: true, text });
  } catch (error) {
    console.error('File parsing error:', error);
    res.status(500).json({ error: 'Failed to parse document' });
  }
});

module.exports = router;
