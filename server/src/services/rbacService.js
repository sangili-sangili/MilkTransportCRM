const ApiError = require('../utils/ApiError');
const { sequelize, RbacRole, RbacPermission } = require('../models');
const { recordAudit } = require('./auditService');

const VALID_MENUS = [
  'dashboard',
  'milk_reports',
  'enquiries',
  'users',
  'payments',
  'accounts',
  'reports',
  'rbac',
  'settings',
];

function serializeRole(role) {
  const permissions = {};
  for (const menuKey of VALID_MENUS) {
    permissions[menuKey] = { view: false, create: false, edit: false, delete: false, approve: false };
  }
  for (const perm of role.permissions || []) {
    permissions[perm.menuKey] = {
      view: Boolean(perm.canView),
      create: Boolean(perm.canCreate),
      edit: Boolean(perm.canEdit),
      delete: Boolean(perm.canDelete),
      approve: Boolean(perm.canApprove),
    };
  }
  return {
    id: role.id,
    name: role.name,
    displayName: role.displayName,
    description: role.description,
    permissions,
  };
}

async function resolveRole(roleIdentifier) {
  const raw = String(roleIdentifier || '').trim();
  let role = null;

  if (/^\d+$/.test(raw)) {
    role = await RbacRole.findByPk(Number(raw), {
      include: [{ model: RbacPermission, as: 'permissions' }],
    });
  } else {
    const normalizedName =
      raw === 'role-admin' ? 'ADMIN' : raw === 'role-sub-admin' ? 'SUB_ADMIN' : raw.toUpperCase();
    role = await RbacRole.findOne({
      where: { name: normalizedName },
      include: [{ model: RbacPermission, as: 'permissions' }],
    });
  }

  if (!role) throw ApiError.notFound(`RBAC role "${raw}" not found`);
  return role;
}

async function listRoles() {
  const roles = await RbacRole.findAll({
    where: { name: ['ADMIN', 'SUB_ADMIN'] },
    include: [{ model: RbacPermission, as: 'permissions' }],
    order: [['id', 'ASC']],
  });
  return roles.map(serializeRole);
}

async function updateRolePermissions(roleIdentifier, permissionsPayload, editedByUserId) {
  if (!permissionsPayload || typeof permissionsPayload !== 'object') {
    throw ApiError.badRequest('permissions object is required');
  }

  const role = await resolveRole(roleIdentifier);
  const previousSnapshot = serializeRole(role).permissions;

  await sequelize.transaction(async (transaction) => {
    for (const menuKey of VALID_MENUS) {
      const entry = permissionsPayload[menuKey];
      if (!entry) continue;

      const values = {
        canView: Boolean(entry.view),
        canCreate: Boolean(entry.create),
        canEdit: Boolean(entry.edit),
        canDelete: Boolean(entry.delete),
        canApprove: Boolean(entry.approve),
      };

      const [perm, created] = await RbacPermission.findOrCreate({
        where: { roleId: role.id, menuKey },
        defaults: { roleId: role.id, menuKey, ...values },
        transaction,
      });

      if (!created) {
        await perm.update(values, { transaction });
      }
    }

    await recordAudit({
      entityType: 'RbacRole',
      entityId: role.name,
      action: 'UPDATE',
      editedByUserId,
      oldValue: previousSnapshot,
      newValue: permissionsPayload,
      transaction,
    });
  });

  const updated = await resolveRole(role.id);
  return serializeRole(updated);
}

module.exports = { listRoles, updateRolePermissions };
