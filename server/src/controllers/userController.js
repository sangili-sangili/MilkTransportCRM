const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/userService');

const listByGroup = asyncHandler(async (_req, res) => {
  const data = await userService.listByGroup();
  res.status(200).json(data);
});

const createUser = asyncHandler(async (req, res) => {
  const created = await userService.createUser(req.params.group, req.body || {});
  res.status(201).json(created);
});

const updateUser = asyncHandler(async (req, res) => {
  const updated = await userService.updateUser(req.params.group, req.params.id, req.body || {});
  res.status(200).json(updated);
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteUser(req.params.group, req.params.id);
  res.status(200).json(result);
});

const listCustomerPayments = asyncHandler(async (req, res) => {
  const rows = await userService.listCustomerPayments(req.params.id);
  res.status(200).json(rows);
});

const recordCustomerPayment = asyncHandler(async (req, res) => {
  const result = await userService.recordCustomerPayment(req.params.id, req.body || {}, req.user.id);
  res.status(201).json(result);
});

module.exports = {
  listByGroup,
  createUser,
  updateUser,
  deleteUser,
  listCustomerPayments,
  recordCustomerPayment,
};
