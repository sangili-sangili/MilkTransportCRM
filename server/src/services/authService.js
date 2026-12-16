const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User, RbacRole, RbacPermission } = require('../models');

function formatPermissionsMap(permissions = []) {
  const map = {};
  for (const perm of permissions) {
    map[perm.menuKey] = {
      view: Boolean(perm.canView),
      create: Boolean(perm.canCreate),
      edit: Boolean(perm.canEdit),
      delete: Boolean(perm.canDelete),
      approve: Boolean(perm.canApprove),
    };
  }
  return map;
}

function sanitizeUser(user) {
  return {
    id: user.userCode || String(user.id),
    dbId: user.id,
    userCode: user.userCode,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    avatarInitials: user.avatarInitials,
    permissions: formatPermissionsMap(user.rbacRole?.permissions || []),
  };
}

function signTokens(user) {
  const payload = {
    sub: user.id,
    userCode: user.userCode,
    role: user.role,
  };
  const accessToken = jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
  const refreshToken = jwt.sign(payload, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpiresIn });
  return { accessToken, refreshToken };
}

async function login({ email, identifier, password, portal }) {
  const lookup = String(identifier || email || '').trim();
  if (!lookup || !password) {
    throw ApiError.badRequest('Email/phone and password are required');
  }

  const user = await User.findOne({
    where: {
      [Op.or]: [{ email: lookup }, { phone: lookup }, { userCode: lookup }],
    },
    include: [
      {
        model: RbacRole,
        as: 'rbacRole',
        include: [{ model: RbacPermission, as: 'permissions' }],
      },
    ],
  });

  if (!user) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  if (user.status !== 'ACTIVE') {
    throw ApiError.forbidden(`Account is currently ${user.status.toLowerCase()}`);
  }

  if (portal === 'admin' && !['ADMIN', 'SUB_ADMIN'].includes(user.role)) {
    throw ApiError.forbidden('Web Admin Panel access is restricted to Admin and Sub Admin roles');
  }

  await user.update({ lastLoginAt: new Date() });

  const tokens = signTokens(user);
  return {
    ...tokens,
    user: sanitizeUser(user),
  };
}

async function refreshAccessToken(refreshToken) {
  if (!refreshToken) {
    throw ApiError.badRequest('Refresh token is required');
  }

  const decoded = jwt.verify(refreshToken, env.jwt.refreshSecret);
  const user = await User.findByPk(decoded.sub);
  if (!user || user.status !== 'ACTIVE') {
    throw ApiError.unauthorized('Invalid refresh session');
  }

  const accessToken = jwt.sign(
    { sub: user.id, userCode: user.userCode, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  return { accessToken };
}

async function fetchProfile(userId) {
  const user = await User.findByPk(userId, {
    include: [
      {
        model: RbacRole,
        as: 'rbacRole',
        include: [{ model: RbacPermission, as: 'permissions' }],
      },
    ],
  });
  if (!user) throw ApiError.notFound('User not found');
  return sanitizeUser(user);
}

module.exports = { login, refreshAccessToken, fetchProfile, sanitizeUser };
