const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboardService');

const getOverview = asyncHandler(async (_req, res) => {
  const overview = await dashboardService.getOverview();
  res.status(200).json(overview);
});

module.exports = { getOverview };
