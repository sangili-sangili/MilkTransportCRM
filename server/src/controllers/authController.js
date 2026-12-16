const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body || {});
  res.status(200).json(result);
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refreshAccessToken(req.body?.refreshToken);
  res.status(200).json(result);
});

const getProfile = asyncHandler(async (req, res) => {
  const user = await authService.fetchProfile(req.user.id);
  res.status(200).json(user);
});

module.exports = { login, refresh, getProfile };
