const asyncHandler = require('../utils/asyncHandler');
const accountService = require('../services/accountService');

const getLedger = asyncHandler(async (_req, res) => {
  const data = await accountService.getLedger();
  res.status(200).json(data);
});

const addLedgerEntry = asyncHandler(async (req, res) => {
  const created = await accountService.addLedgerEntry(req.body || {}, req.user.id);
  res.status(201).json(created);
});

const getFeedInventory = asyncHandler(async (_req, res) => {
  const data = await accountService.getFeedInventory();
  res.status(200).json(data);
});

const getRecentFeedDisbursed = asyncHandler(async (_req, res) => {
  const data = await accountService.getRecentFeedDisbursed();
  res.status(200).json(data);
});

const getStaffPayroll = asyncHandler(async (_req, res) => {
  const data = await accountService.getStaffPayroll();
  res.status(200).json(data);
});

const generateStaffPayroll = asyncHandler(async (req, res) => {
  const result = await accountService.generateStaffPayroll(req.body || {}, req.user.id);
  res.status(201).json(result);
});

const payStaffSalary = asyncHandler(async (req, res) => {
  const result = await accountService.payStaffSalary(req.params.id, req.body || {}, req.user.id);
  res.status(200).json(result);
});

const getLoanFeedAccounts = asyncHandler(async (_req, res) => {
  const data = await accountService.getLoanFeedAccounts();
  res.status(200).json(data);
});

const updateCycleDeduction = asyncHandler(async (req, res) => {
  const result = await accountService.updateCycleDeduction(
    req.params.id,
    req.body?.cycleDeductionAmount,
    req.user.id
  );
  res.status(200).json(result);
});

const recordRecovery = asyncHandler(async (req, res) => {
  const result = await accountService.recordRecovery(req.params.id, req.body || {}, req.user.id);
  res.status(200).json(result);
});

const recordCowFoodPurchase = asyncHandler(async (req, res) => {
  const result = await accountService.recordThirdPartyCowFoodPurchase(req.body || {}, req.user.id);
  res.status(201).json(result);
});

module.exports = {
  getLedger,
  addLedgerEntry,
  getFeedInventory,
  getRecentFeedDisbursed,
  getStaffPayroll,
  generateStaffPayroll,
  payStaffSalary,
  getLoanFeedAccounts,
  updateCycleDeduction,
  recordRecovery,
  recordCowFoodPurchase,
};
