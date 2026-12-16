const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/paymentService');

const listSettlements = asyncHandler(async (req, res) => {
  const data = await paymentService.listSettlements(req.query);
  res.status(200).json(data);
});

const markPaid = asyncHandler(async (req, res) => {
  const result = await paymentService.markPaid(req.params.id, req.body || {}, req.user.id);
  res.status(200).json(result);
});

module.exports = { listSettlements, markPaid };
