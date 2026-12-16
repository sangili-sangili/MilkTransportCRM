module.exports = (sequelize, DataTypes) => {
  const Route = sequelize.define(
    'Route',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      code: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false, unique: true },
      vehicleNo: { type: DataTypes.STRING(50), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'routes', underscored: true }
  );

  Route.associate = (db) => {
    Route.belongsToMany(db.StaffProfile, {
      through: db.StaffRoute,
      foreignKey: 'route_id',
      otherKey: 'staff_id',
      as: 'staffMembers',
    });
    Route.hasMany(db.ClientProfile, { foreignKey: 'route_id', as: 'clients' });
    Route.hasMany(db.MilkProcurementLog, { foreignKey: 'route_id', as: 'procurementLogs' });
    Route.hasMany(db.ShrinkageReconciliation, { foreignKey: 'route_id', as: 'shrinkageLogs' });
    Route.hasMany(db.FeedDisbursement, { foreignKey: 'route_id', as: 'feedDisbursements' });
  };

  return Route;
};
