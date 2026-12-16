module.exports = (sequelize, DataTypes) => {
  const ClientProfile = sequelize.define(
    'ClientProfile',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
      clientCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      farmerCode: { type: DataTypes.STRING(40), allowNull: true, unique: true },
      village: { type: DataTypes.STRING(120), allowNull: true },
      routeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      assignedStaffId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      cowsCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      cycleType: {
        type: DataTypes.ENUM('FIFTEEN_DAY', 'THIRTY_DAY'),
        allowNull: false,
        defaultValue: 'FIFTEEN_DAY',
      },
      avgDailyLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      ratePerLiter: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 42.5 },
      activeBalance: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      qrCodeToken: { type: DataTypes.STRING(120), allowNull: true, unique: true },
      aadhaarNumber: { type: DataTypes.STRING(30), allowNull: true },
      address: { type: DataTypes.TEXT, allowNull: true },
      accountNumber: { type: DataTypes.STRING(50), allowNull: true },
      bankName: { type: DataTypes.STRING(100), allowNull: true },
      ifscCode: { type: DataTypes.STRING(20), allowNull: true },
      upiId: { type: DataTypes.STRING(100), allowNull: true },
    },
    { tableName: 'client_profiles', underscored: true }
  );

  ClientProfile.associate = (db) => {
    ClientProfile.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });
    ClientProfile.belongsTo(db.Route, { foreignKey: 'route_id', as: 'route' });
    ClientProfile.belongsTo(db.StaffProfile, { foreignKey: 'assigned_staff_id', as: 'assignedStaff' });
    ClientProfile.hasMany(db.MilkProcurementLog, { foreignKey: 'client_id', as: 'procurementLogs' });
    ClientProfile.hasMany(db.EnquiryRequest, { foreignKey: 'client_id', as: 'enquiries' });
    ClientProfile.hasMany(db.FeedDisbursement, { foreignKey: 'client_id', as: 'feedDisbursements' });
    ClientProfile.hasMany(db.LoanFeedRecord, { foreignKey: 'client_id', as: 'loanFeedRecords' });
    ClientProfile.hasMany(db.ClientSettlement, { foreignKey: 'client_id', as: 'settlements' });
  };

  return ClientProfile;
};
