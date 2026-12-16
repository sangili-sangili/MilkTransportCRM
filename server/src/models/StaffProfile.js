module.exports = (sequelize, DataTypes) => {
  const StaffProfile = sequelize.define(
    'StaffProfile',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
      staffCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      joinedDate: { type: DataTypes.DATEONLY, allowNull: false },
      baseSalary: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      commissionPerLiter: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      aadhaarNumber: { type: DataTypes.STRING(30), allowNull: true },
      panNumber: { type: DataTypes.STRING(20), allowNull: true },
      drivingLicense: { type: DataTypes.STRING(50), allowNull: true },
      emergencyContact: { type: DataTypes.STRING(120), allowNull: true },
      address: { type: DataTypes.TEXT, allowNull: true },
      accountNumber: { type: DataTypes.STRING(50), allowNull: true },
      bankName: { type: DataTypes.STRING(100), allowNull: true },
      ifscCode: { type: DataTypes.STRING(20), allowNull: true },
      upiId: { type: DataTypes.STRING(100), allowNull: true },
    },
    { tableName: 'staff_profiles', underscored: true }
  );

  StaffProfile.associate = (db) => {
    StaffProfile.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });
    StaffProfile.belongsToMany(db.Route, {
      through: db.StaffRoute,
      foreignKey: 'staff_id',
      otherKey: 'route_id',
      as: 'routes',
    });
    StaffProfile.hasMany(db.ClientProfile, { foreignKey: 'assigned_staff_id', as: 'assignedClients' });
    StaffProfile.hasMany(db.MilkProcurementLog, { foreignKey: 'staff_id', as: 'procurementLogs' });
    StaffProfile.hasMany(db.EnquiryRequest, { foreignKey: 'staff_id', as: 'enquiries' });
    StaffProfile.hasMany(db.LoanFeedRecord, { foreignKey: 'staff_id', as: 'loanFeedRecords' });
    StaffProfile.hasMany(db.StaffPayroll, { foreignKey: 'staff_id', as: 'payrolls' });
    StaffProfile.hasMany(db.CustomerPayment, { foreignKey: 'collected_by_staff_id', as: 'collectedPayments' });
  };

  return StaffProfile;
};
