const asyncHandler = require('../utils/asyncHandler');
const milkReportService = require('../services/milkReportService');

const getProcurement = asyncHandler(async (req, res) => {
  const data = await milkReportService.getProcurementLogs(req.query);
  res.status(200).json(data);
});

const createProcurement = asyncHandler(async (req, res) => {
  const created = await milkReportService.createProcurementLog(req.body || {}, req.user.id);
  res.status(201).json(created);
});

const getSales = asyncHandler(async (req, res) => {
  const data = await milkReportService.getSalesLogs(req.query);
  res.status(200).json(data);
});

const createSale = asyncHandler(async (req, res) => {
  const created = await milkReportService.createSalesLog(req.body || {}, req.user.id);
  res.status(201).json(created);
});

const getShrinkage = asyncHandler(async (req, res) => {
  const data = await milkReportService.getShrinkageLogs(req.query);
  res.status(200).json(data);
});

const reconcileShrinkage = asyncHandler(async (req, res) => {
  const data = await milkReportService.reconcileShrinkage(req.body || {}, req.user.id);
  res.status(200).json(data);
});

const getDispatchBalance = asyncHandler(async (req, res) => {
  const data = await milkReportService.getDispatchBalance(req.query);
  res.status(200).json(data);
});

const dispatchMainFactory = asyncHandler(async (req, res) => {
  const data = await milkReportService.dispatchBalanceToMainFactory(req.body || {}, req.user.id);
  res.status(201).json(data);
});

module.exports = {
  getProcurement,
  createProcurement,
  getSales,
  createSale,
  getShrinkage,
  reconcileShrinkage,
  getDispatchBalance,
  dispatchMainFactory,
};
