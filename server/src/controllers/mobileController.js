const asyncHandler = require('../utils/asyncHandler');
const mobileService = require('../services/mobileService');

const staffHome = asyncHandler(async (req, res) => {
  const data = await mobileService.getStaffHome(req.user.id);
  res.status(200).json(data);
});

const clientByQr = asyncHandler(async (req, res) => {
  const data = await mobileService.getClientByQr(req.params.qrToken);
  res.status(200).json(data);
});

const syncCollections = asyncHandler(async (req, res) => {
  const entries = Array.isArray(req.body?.entries) ? req.body.entries : [req.body];
  const result = await mobileService.syncOfflineCollections(req.user.id, entries);
  res.status(201).json(result);
});

const customerDelivery = asyncHandler(async (req, res) => {
  const result = await mobileService.recordCustomerDelivery(req.user.id, req.body || {});
  res.status(201).json(result);
});

const clientDashboard = asyncHandler(async (req, res) => {
  const data = await mobileService.getClientDashboard(req.user.id);
  res.status(200).json(data);
});

const clientPassbook = asyncHandler(async (req, res) => {
  const data = await mobileService.getClientPassbook(req.user.id);
  res.status(200).json(data);
});

const clientSettlements = asyncHandler(async (req, res) => {
  const data = await mobileService.getClientSettlements(req.user.id);
  res.status(200).json(data);
});

const submitClientEnquiry = asyncHandler(async (req, res) => {
  const created = await mobileService.submitClientEnquiry(req.user.id, req.body || {});
  res.status(201).json(created);
});

module.exports = {
  staffHome,
  clientByQr,
  syncCollections,
  customerDelivery,
  clientDashboard,
  clientPassbook,
  clientSettlements,
  submitClientEnquiry,
};
