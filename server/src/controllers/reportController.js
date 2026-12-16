const asyncHandler = require('../utils/asyncHandler');
const reportService = require('../services/reportService');

const getAnalytics = asyncHandler(async (_req, res) => {
  const data = await reportService.getAnalytics();
  res.status(200).json(data);
});

const getAgingDues = asyncHandler(async (_req, res) => {
  const data = await reportService.getAgingDues();
  res.status(200).json(data);
});

module.exports = { getAnalytics, getAgingDues };
