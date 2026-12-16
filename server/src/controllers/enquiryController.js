const asyncHandler = require('../utils/asyncHandler');
const enquiryService = require('../services/enquiryService');

const list = asyncHandler(async (_req, res) => {
  const data = await enquiryService.listEnquiries();
  res.status(200).json(data);
});

const create = asyncHandler(async (req, res) => {
  const created = await enquiryService.createEnquiry(req.body || {});
  res.status(201).json(created);
});

const decide = asyncHandler(async (req, res) => {
  const result = await enquiryService.decideEnquiry(req.params.id, req.body || {}, req.user.id);
  res.status(200).json(result);
});

module.exports = { list, create, decide };
