module.exports = (sequelize, DataTypes) => {
  const SystemSettings = sequelize.define(
    'SystemSettings',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: false, primaryKey: true, defaultValue: 1 },
      companyName: { type: DataTypes.STRING(150), allowNull: false, defaultValue: 'MilkTransportCRM' },
      companyAddress: { type: DataTypes.TEXT, allowNull: true },
      companyLogo: { type: DataTypes.TEXT('long'), allowNull: true },
      companyPhone: { type: DataTypes.STRING(30), allowNull: true },
      companyEmail: { type: DataTypes.STRING(150), allowNull: true },
      defaultCycle: {
        type: DataTypes.ENUM('FIFTEEN_DAY', 'THIRTY_DAY'),
        allowNull: false,
        defaultValue: 'FIFTEEN_DAY',
      },
      firstCycleEndDay: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 15 },
      payoutGraceDays: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 2 },
      autoDeductFeed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      autoDeductLoans: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      maxAdvancePercentOfCycleMilk: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 40 },
      shrinkageAlertThresholdPercent: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 1.8 },
      clientInhouseRatePerLiter: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 42.5 },
      retailInhouseRatePerLiter: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 54.0 },
      smtpHost: { type: DataTypes.STRING(150), allowNull: true },
      smtpPort: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: 587 },
      smtpUser: { type: DataTypes.STRING(150), allowNull: true },
      smtpPass: { type: DataTypes.STRING(255), allowNull: true },
      smtpFromEmail: { type: DataTypes.STRING(150), allowNull: true },
    },
    { tableName: 'system_settings', underscored: true }
  );

  return SystemSettings;
};
