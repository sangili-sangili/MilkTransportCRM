const asyncHandler = require('../utils/asyncHandler');
const routeService = require('../services/routeService');

const listRoutes = asyncHandler(async (_req, res) => {
  const data = await routeService.listRoutes();
  res.status(200).json(data);
});

const createRoute = asyncHandler(async (req, res) => {
  const created = await routeService.createRoute(req.body || {});
  res.status(201).json(created);
});

const updateRoute = asyncHandler(async (req, res) => {
  const updated = await routeService.updateRoute(req.params.id, req.body || {});
  res.status(200).json(updated);
});

const deleteRoute = asyncHandler(async (req, res) => {
  const result = await routeService.deleteRoute(req.params.id);
  res.status(200).json(result);
});

module.exports = { listRoutes, createRoute, updateRoute, deleteRoute };
