const { AuditLog } = require('../models');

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

module.exports = { recordAudit };
