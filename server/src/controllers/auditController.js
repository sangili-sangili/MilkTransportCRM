const asyncHandler = require('../utils/asyncHandler');
const auditService = require('../services/auditService');

const listAuditLogs = asyncHandler(async (req, res) => {
  const rows = await auditService.listAuditLogs(req.query);
  res.status(200).json(rows);
});

module.exports = { listAuditLogs };
