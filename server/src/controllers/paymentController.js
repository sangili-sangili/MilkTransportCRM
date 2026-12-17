const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/paymentService');
const accountService = require('../services/accountService');

const listSettlements = asyncHandler(async (req, res) => {
  const data = await paymentService.listSettlements(req.query);
  res.status(200).json(data);
});

const listStaffPayrolls = asyncHandler(async (_req, res) => {
  const data = await accountService.getStaffPayroll();
  res.status(200).json(data);
});

const generateSettlements = asyncHandler(async (req, res) => {
  const result = await paymentService.generateSettlements(req.body || {}, req.user.id);
  res.status(201).json(result);
});

const markPaid = asyncHandler(async (req, res) => {
  const result = await paymentService.markPaid(req.params.id, req.body || {}, req.user.id);
  res.status(200).json(result);
});

const sendClientPayslipMail = asyncHandler(async (req, res) => {
  const result = await paymentService.sendClientPayslipMail(req.params.id, req.body || {}, req.user.id);
  res.status(200).json(result);
});

const sendStaffPayslipMail = asyncHandler(async (req, res) => {
  const result = await paymentService.sendStaffPayslipMail(req.params.id, req.body || {}, req.user.id);
  res.status(200).json(result);
});

const sendBulkPayslipMails = asyncHandler(async (req, res) => {
  const result = await paymentService.sendBulkPayslipMails(req.body || {}, req.user.id);
  res.status(200).json(result);
});

module.exports = {
  listSettlements,
  listStaffPayrolls,
  generateSettlements,
  markPaid,
  sendClientPayslipMail,
  sendStaffPayslipMail,
  sendBulkPayslipMails,
};
