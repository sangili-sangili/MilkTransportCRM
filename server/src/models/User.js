module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      userCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      email: { type: DataTypes.STRING(150), allowNull: true, unique: true },
      phone: { type: DataTypes.STRING(30), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING(255), allowNull: false },
      role: {
        type: DataTypes.ENUM('ADMIN', 'SUB_ADMIN', 'STAFF', 'CLIENT'),
        allowNull: false,
        defaultValue: 'STAFF',
      },
      rbacRoleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      status: {
        type: DataTypes.ENUM('ACTIVE', 'INACTIVE', 'ON_LEAVE'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      avatarInitials: { type: DataTypes.STRING(10), allowNull: true },
      lastLoginAt: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'users', underscored: true }
  );

  User.associate = (db) => {
    User.belongsTo(db.RbacRole, { foreignKey: 'rbac_role_id', as: 'rbacRole' });
    User.hasOne(db.StaffProfile, { foreignKey: 'user_id', as: 'staffProfile' });
    User.hasOne(db.ClientProfile, { foreignKey: 'user_id', as: 'clientProfile' });
    User.hasMany(db.EnquiryRequest, { foreignKey: 'reviewed_by_user_id', as: 'reviewedEnquiries' });
    User.hasMany(db.LedgerTransaction, { foreignKey: 'created_by_user_id', as: 'createdTransactions' });
    User.hasMany(db.AuditLog, { foreignKey: 'edited_by_user_id', as: 'auditLogs' });
  };

  return User;
};
