module.exports = (sequelize, DataTypes) => {
  const ShrinkageReconciliation = sequelize.define(
    'ShrinkageReconciliation',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      reconCode: { type: DataTypes.STRING(40), allowNull: true, unique: true },
      reconDate: { type: DataTypes.DATEONLY, allowNull: false },
      routeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      procuredLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      dispatchedLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      acceptedLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      varianceLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      variancePercent: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      avgRate: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      lossValue: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: { type: DataTypes.ENUM('NORMAL', 'ALERT'), allowNull: false, defaultValue: 'NORMAL' },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'shrinkage_reconciliations', underscored: true }
  );

  ShrinkageReconciliation.associate = (db) => {
    ShrinkageReconciliation.belongsTo(db.Route, { foreignKey: 'route_id', as: 'route' });
  };

  return ShrinkageReconciliation;
};
