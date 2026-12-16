const asyncHandler = require('../utils/asyncHandler');
const rbacService = require('../services/rbacService');

const listRoles = asyncHandler(async (_req, res) => {
  const roles = await rbacService.listRoles();
  res.status(200).json(roles);
});

const updatePermissions = asyncHandler(async (req, res) => {
  const updated = await rbacService.updateRolePermissions(
    req.params.roleId,
    req.body?.permissions,
    req.user.id
  );
  res.status(200).json(updated);
});

module.exports = { listRoles, updatePermissions };
