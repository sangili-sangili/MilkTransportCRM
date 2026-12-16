const { Op } = require('sequelize');
const ApiError = require('./ApiError');

/**
 * Resolves a record by numeric primary key or unique business code (e.g. "ST-01", "CL-104").
 */
async function resolveByIdOrCode(Model, idOrCode, codeField, options = {}) {
  const raw = String(idOrCode || '').trim();
  if (!raw) throw ApiError.badRequest('Resource identifier is required');

  const isNumericId = /^\d+$/.test(raw);
  const where = isNumericId
    ? { [Op.or]: [{ id: Number(raw) }, ...(codeField ? [{ [codeField]: raw }] : [])] }
    : codeField
      ? { [codeField]: raw }
      : { id: -1 };

  const record = await Model.findOne({ where, ...options });
  if (!record) {
    throw ApiError.notFound(`${Model.name} not found for identifier "${raw}"`);
  }
  return record;
}

/**
 * Generates a unique prefixed code using timestamp + random suffix to prevent collisions.
 */
function generateCode(prefix) {
  const stamp = Date.now().toString().slice(-5);
  const rand = Math.floor(10 + Math.random() * 89);
  return `${prefix}-${stamp}${rand}`;
}

module.exports = { resolveByIdOrCode, generateCode };
