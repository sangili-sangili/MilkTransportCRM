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
 * Resolves a ClientProfile by numeric id, clientCode/farmerCode, or linked User name.
 */
async function resolveClient({ ClientProfile, User }, { clientId, clientCode, clientName }, options = {}) {
  const candidates = [clientId, clientCode].map((v) => String(v || '').trim()).filter(Boolean);

  for (const val of candidates) {
    const isNum = /^\d+$/.test(val);
    const found = await ClientProfile.findOne({
      where: isNum
        ? { [Op.or]: [{ id: Number(val) }, { clientCode: val }] }
        : { [Op.or]: [{ clientCode: val }, { farmerCode: val }] },
      include: [{ model: User, as: 'user' }],
      ...options,
    });
    if (found) return found;
  }

  const rawName = String(clientName || clientId || '').trim();
  if (rawName) {
    const cleanName = rawName.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const byName = await ClientProfile.findOne({
      include: [
        {
          model: User,
          as: 'user',
          where: { name: { [Op.like]: `%${cleanName}%` } },
        },
      ],
      ...options,
    });
    if (byName) return byName;
  }

  throw ApiError.notFound(`Client not found for "${rawName || candidates.join(', ')}"`);
}

/**
 * Resolves a Customer/Factory by numeric id, customerCode, or name.
 */
async function resolveCustomer(Customer, { customerId, customerCode, buyerName }, options = {}) {
  const candidates = [customerId, customerCode].map((v) => String(v || '').trim()).filter(Boolean);

  for (const val of candidates) {
    const isNum = /^\d+$/.test(val);
    const found = await Customer.findOne({
      where: isNum
        ? { [Op.or]: [{ id: Number(val) }, { customerCode: val }] }
        : { customerCode: val },
      ...options,
    });
    if (found) return found;
  }

  const name = String(buyerName || customerId || '').trim();
  if (name) {
    const byName = await Customer.findOne({
      where: { name: { [Op.like]: `%${name}%` } },
      ...options,
    });
    if (byName) return byName;
  }

  throw ApiError.notFound(`Customer/Factory not found for "${name || candidates.join(', ')}"`);
}

/**
 * Generates a unique prefixed code using timestamp + random suffix to prevent collisions.
 */
function generateCode(prefix) {
  const stamp = Date.now().toString().slice(-5);
  const rand = Math.floor(10 + Math.random() * 89);
  return `${prefix}-${stamp}${rand}`;
}

module.exports = { resolveByIdOrCode, resolveClient, resolveCustomer, generateCode };
