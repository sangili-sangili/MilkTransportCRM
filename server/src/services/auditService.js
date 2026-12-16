const { AuditLog, User } = require('../models');

/**
 * Records an immutable audit entry for critical operational & financial changes.
 */
async function recordAudit({ entityType, entityId, action, editedByUserId = null, oldValue = null, newValue = null, transaction }) {
  return AuditLog.create(
    {
      entityType,
      entityId: String(entityId),
      action,
      editedByUserId,
      oldValue,
      newValue,
    },
    { transaction }
  );
}

async function listAuditLogs({ entityType, limit = 50 } = {}) {
  const where = {};
  if (entityType && entityType !== 'ALL') {
    where.entityType = entityType;
  }

  const rows = await AuditLog.findAll({
    where,
    include: [{ model: User, as: 'editedBy', attributes: ['name', 'userCode', 'role'] }],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit: Math.min(200, Math.max(1, Number(limit) || 50)),
  });

  return rows.map((r) => ({
    id: r.id,
    entityType: r.entityType,
    entityId: r.entityId,
    action: r.action,
    editedByName: r.editedBy?.name || 'System',
    editedByRole: r.editedBy?.role || '',
    oldValue: r.oldValue,
    newValue: r.newValue,
    createdAt: r.createdAt,
  }));
}

module.exports = { recordAudit, listAuditLogs };
