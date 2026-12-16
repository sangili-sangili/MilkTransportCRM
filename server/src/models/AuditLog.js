module.exports = (sequelize, DataTypes) => {
  const AuditLog = sequelize.define(
    'AuditLog',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      entityType: { type: DataTypes.STRING(80), allowNull: false },
      entityId: { type: DataTypes.STRING(60), allowNull: false },
      action: { type: DataTypes.STRING(40), allowNull: false },
      editedByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      oldValue: { type: DataTypes.JSON, allowNull: true },
      newValue: { type: DataTypes.JSON, allowNull: true },
    },
    { tableName: 'audit_logs', underscored: true, updatedAt: false }
  );

  AuditLog.associate = (db) => {
    AuditLog.belongsTo(db.User, { foreignKey: 'edited_by_user_id', as: 'editedBy' });
  };

  return AuditLog;
};
