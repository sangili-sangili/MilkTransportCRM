module.exports = (sequelize, DataTypes) => {
  const StaffPayroll = sequelize.define(
    'StaffPayroll',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      payrollCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      staffId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      monthKey: { type: DataTypes.STRING(10), allowNull: false },
      salaryStartDate: { type: DataTypes.DATEONLY, allowNull: false },
      salaryEndDate: { type: DataTypes.DATEONLY, allowNull: false },
      collectedLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      collectionAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      baseSalary: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      incentiveAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      loanDeduction: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      advanceDeduction: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      shortageDeduction: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      netSalary: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: DataTypes.ENUM('PENDING', 'READY', 'PAID'),
        allowNull: false,
        defaultValue: 'READY',
      },
      paymentMode: {
        type: DataTypes.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: true,
      },
      paidAt: { type: DataTypes.DATEONLY, allowNull: true },
      utrNumber: { type: DataTypes.STRING(80), allowNull: true },
    },
    { tableName: 'staff_payrolls', underscored: true }
  );

  StaffPayroll.associate = (db) => {
    StaffPayroll.belongsTo(db.StaffProfile, { foreignKey: 'staff_id', as: 'staff' });
  };

  return StaffPayroll;
};
