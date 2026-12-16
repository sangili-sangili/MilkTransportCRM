module.exports = (sequelize, DataTypes) => {
  const RateChartTier = sequelize.define(
    'RateChartTier',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      minFat: { type: DataTypes.DECIMAL(4, 2), allowNull: false },
      maxFat: { type: DataTypes.DECIMAL(4, 2), allowNull: false },
      minSnf: { type: DataTypes.DECIMAL(4, 2), allowNull: false },
      baseRate: { type: DataTypes.DECIMAL(8, 2), allowNull: false },
      incentivePerDecimalFat: { type: DataTypes.DECIMAL(6, 2), allowNull: false },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'rate_chart_tiers', underscored: true }
  );

  return RateChartTier;
};
