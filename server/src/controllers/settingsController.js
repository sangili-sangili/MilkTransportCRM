const asyncHandler = require('../utils/asyncHandler');
const settingsService = require('../services/settingsService');

const getSettings = asyncHandler(async (_req, res) => {
  const data = await settingsService.getSettings();
  res.status(200).json(data);
});

const saveSettings = asyncHandler(async (req, res) => {
  const updated = await settingsService.saveSettings(req.body || {}, req.user.id);
  res.status(200).json(updated);
});

module.exports = { getSettings, saveSettings };
