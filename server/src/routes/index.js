const express = require('express');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'milk-transport-crm-server',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
