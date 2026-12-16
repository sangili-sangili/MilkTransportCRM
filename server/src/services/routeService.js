const ApiError = require('../utils/ApiError');
const { generateCode, resolveByIdOrCode } = require('../utils/lookup');
const { Route, StaffProfile, ClientProfile } = require('../models');

async function listRoutes() {
  const routes = await Route.findAll({
    include: [
      { model: StaffProfile, as: 'staffMembers', attributes: ['id'], through: { attributes: [] } },
      { model: ClientProfile, as: 'clients', attributes: ['id'] },
    ],
    order: [['id', 'ASC']],
  });

  return routes.map((r) => ({
    id: r.code || String(r.id),
    dbId: r.id,
    code: r.code,
    name: r.name,
    vehicleNo: r.vehicleNo || '',
    isActive: Boolean(r.isActive),
    staffCount: r.staffMembers?.length || 0,
    clientCount: r.clients?.length || 0,
  }));
}

async function createRoute(payload) {
  const name = String(payload.name || '').trim();
  if (!name) throw ApiError.badRequest('Route name is required');

  const route = await Route.create({
    code: String(payload.code || '').trim() || generateCode('RT'),
    name,
    vehicleNo: payload.vehicleNo ? String(payload.vehicleNo).trim() : null,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
  });

  return {
    id: route.code,
    dbId: route.id,
    code: route.code,
    name: route.name,
    vehicleNo: route.vehicleNo || '',
    isActive: Boolean(route.isActive),
    staffCount: 0,
    clientCount: 0,
  };
}

async function updateRoute(idOrCode, payload) {
  const route = await resolveByIdOrCode(Route, idOrCode, 'code');
  await route.update({
    name: payload.name !== undefined ? String(payload.name).trim() : route.name,
    vehicleNo: payload.vehicleNo !== undefined ? payload.vehicleNo || null : route.vehicleNo,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : route.isActive,
  });

  return {
    id: route.code,
    dbId: route.id,
    code: route.code,
    name: route.name,
    vehicleNo: route.vehicleNo || '',
    isActive: Boolean(route.isActive),
  };
}

async function deleteRoute(idOrCode) {
  const route = await resolveByIdOrCode(Route, idOrCode, 'code');
  await route.destroy();
  return { id: route.code, deleted: true };
}

module.exports = { listRoutes, createRoute, updateRoute, deleteRoute };
