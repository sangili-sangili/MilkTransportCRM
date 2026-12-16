module.exports = (sequelize, DataTypes) => {
  const RbacPermission = sequelize.define(
    'RbacPermission',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      roleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      menuKey: { type: DataTypes.STRING(60), allowNull: false },
      canView: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      canCreate: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      canEdit: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      canDelete: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      canApprove: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { tableName: 'rbac_permissions', underscored: true }
  );

  RbacPermission.associate = (db) => {
    RbacPermission.belongsTo(db.RbacRole, { foreignKey: 'role_id', as: 'role' });
  };

  return RbacPermission;
};
