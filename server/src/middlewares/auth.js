const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { User, RbacRole, RbacPermission } = require('../models');

const ADMIN_PANEL_ROLES = new Set(['ADMIN', 'SUB_ADMIN']);

const ACTION_FIELD_MAP = {
  view: 'canView',
  create: 'canCreate',
  edit: 'canEdit',
  delete: 'canDelete',
  approve: 'canApprove',
};

/**
 * Verifies the Bearer JWT access token and attaches the authenticated user + permission map.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    throw ApiError.unauthorized('Missing authorization Bearer token');
  }

  const decoded = jwt.verify(token, env.jwt.secret);
  const user = await User.findByPk(decoded.sub, {
    include: [
      {
        model: RbacRole,
        as: 'rbacRole',
        include: [{ model: RbacPermission, as: 'permissions' }],
      },
    ],
  });

  if (!user) {
    throw ApiError.unauthorized('User account no longer exists');
  }

  if (user.status !== 'ACTIVE') {
    throw ApiError.forbidden(`Account is ${user.status.toLowerCase()} and cannot access the system`);
  }

  const permissionMap = {};
  (user.rbacRole?.permissions || []).forEach((perm) => {
    permissionMap[perm.menuKey] = {
      view: Boolean(perm.canView),
      create: Boolean(perm.canCreate),
      edit: Boolean(perm.canEdit),
      delete: Boolean(perm.canDelete),
      approve: Boolean(perm.canApprove),
    };
  });

  req.user = user;
  req.permissions = permissionMap;
  next();
});

/**
 * Restricts Web Admin Panel API access strictly to ADMIN and SUB_ADMIN roles.
 */
function requireAdminPanel(req, _res, next) {
  if (!req.user) {
    return next(ApiError.unauthorized());
  }
  if (!ADMIN_PANEL_ROLES.has(req.user.role)) {
    return next(
      ApiError.forbidden(
        `Web Admin Panel access is restricted to Admin and Sub Admin roles (current role: ${req.user.role})`
      )
    );
  }
  return next();
}

/**
 * Checks dynamic RBAC permissions for a given menu key and action.
 */
function authorizeMenu(menuKey, action = 'view') {
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!ADMIN_PANEL_ROLES.has(req.user.role)) {
      return next(ApiError.forbidden('Web Admin Panel access restricted to Admin and Sub Admin roles'));
    }
    if (req.user.role === 'ADMIN') {
      return next();
    }
    if (!ACTION_FIELD_MAP[action]) {
      return next(new Error(`Invalid RBAC action "${action}"`));
    }
    const allowed = Boolean(req.permissions?.[menuKey]?.[action]);
    if (!allowed) {
      return next(ApiError.forbidden(`Missing "${action}" permission for module "${menuKey}"`));
    }
    return next();
  };
}

/**
 * Restricts endpoint access to specific App roles (e.g. mobile routes for STAFF / CLIENT).
 */
function requireRoles(...roles) {
  const allowed = new Set(roles);
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!allowed.has(req.user.role)) {
      return next(ApiError.forbidden(`Role "${req.user.role}" is not permitted on this endpoint`));
    }
    return next();
  };
}

module.exports = {
  ADMIN_PANEL_ROLES,
  authenticate,
  requireAdminPanel,
  authorizeMenu,
  requireRoles,
};
