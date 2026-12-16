module.exports = (sequelize, DataTypes) => {
  const MilkProcurementLog = sequelize.define(
    'MilkProcurementLog',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      logCode: { type: DataTypes.STRING(40), allowNull: true, unique: true },
      logDate: { type: DataTypes.DATEONLY, allowNull: false },
      clientId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      staffId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      routeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      morningLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      morningFat: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
      morningSnf: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
      eveningLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      eveningFat: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
      eveningSnf: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
      totalLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      ratePerLiter: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 42.5 },
      totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: DataTypes.ENUM('PENDING', 'VERIFIED', 'FLAGGED'),
        allowNull: false,
        defaultValue: 'VERIFIED',
      },
      offlineSyncId: { type: DataTypes.STRING(100), allowNull: true, unique: true },
    },
    { tableName: 'milk_procurement_logs', underscored: true }
  );

  MilkProcurementLog.associate = (db) => {
    MilkProcurementLog.belongsTo(db.ClientProfile, { foreignKey: 'client_id', as: 'client' });
    MilkProcurementLog.belongsTo(db.StaffProfile, { foreignKey: 'staff_id', as: 'staff' });
    MilkProcurementLog.belongsTo(db.Route, { foreignKey: 'route_id', as: 'route' });
  };

  return MilkProcurementLog;
};
