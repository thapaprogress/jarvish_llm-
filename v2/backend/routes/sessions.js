const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ sessions: [], message: 'Session persistence coming in Phase 5' });
});

module.exports = router;
