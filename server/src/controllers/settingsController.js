const asyncHandler = require('../utils/asyncHandler');
const settingsService = require('../services/settingsService');
const mailService = require('../services/mailService');

const getBranding = asyncHandler(async (_req, res) => {
  const data = await settingsService.getBranding();
  res.status(200).json(data);
});

const getSettings = asyncHandler(async (_req, res) => {
  const data = await settingsService.getSettings();
  res.status(200).json(data);
});

const saveSettings = asyncHandler(async (req, res) => {
  const updated = await settingsService.saveSettings(req.body || {}, req.user.id);
  res.status(200).json(updated);
});

const sendTestMail = asyncHandler(async (req, res) => {
  const result = await mailService.sendTestEmail(req.body?.email || req.user?.email);
  res.status(200).json(result);
});

module.exports = { getBranding, getSettings, saveSettings, sendTestMail };
