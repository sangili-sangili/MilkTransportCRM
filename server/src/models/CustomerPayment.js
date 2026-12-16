module.exports = (sequelize, DataTypes) => {
  const CustomerPayment = sequelize.define(
    'CustomerPayment',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      customerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      paymentDate: { type: DataTypes.DATEONLY, allowNull: false },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      paymentMode: {
        type: DataTypes.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: false,
        defaultValue: 'HAND_CASH',
      },
      referenceNo: { type: DataTypes.STRING(80), allowNull: true },
      collectedByStaffId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'customer_payments', underscored: true }
  );

  CustomerPayment.associate = (db) => {
    CustomerPayment.belongsTo(db.Customer, { foreignKey: 'customer_id', as: 'customer' });
    CustomerPayment.belongsTo(db.StaffProfile, { foreignKey: 'collected_by_staff_id', as: 'collectedByStaff' });
  };

  return CustomerPayment;
};
