module.exports = (sequelize, DataTypes) => {
  const RbacRole = sequelize.define(
    'RbacRole',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      displayName: { type: DataTypes.STRING(100), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      isSystem: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'rbac_roles', underscored: true }
  );

  RbacRole.associate = (db) => {
    RbacRole.hasMany(db.RbacPermission, { foreignKey: 'role_id', as: 'permissions' });
    RbacRole.hasMany(db.User, { foreignKey: 'rbac_role_id', as: 'users' });
  };

  return RbacRole;
};
