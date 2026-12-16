module.exports = (sequelize, DataTypes) => {
  const MilkSalesLog = sequelize.define(
    'MilkSalesLog',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      saleCode: { type: DataTypes.STRING(40), allowNull: true, unique: true },
      saleDate: { type: DataTypes.DATEONLY, allowNull: false },
      customerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      buyerType: { type: DataTypes.ENUM('FACTORY', 'RETAIL_CUSTOMER'), allowNull: false },
      channel: {
        type: DataTypes.ENUM('FACTORY_TANKER', 'DIRECT_RETAIL'),
        allowNull: false,
        defaultValue: 'DIRECT_RETAIL',
      },
      shift: {
        type: DataTypes.ENUM('MORNING', 'EVENING', 'FULL_DAY'),
        allowNull: false,
        defaultValue: 'FULL_DAY',
      },
      tankerOrVehicleNo: { type: DataTypes.STRING(80), allowNull: true },
      dispatchedLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      acceptedLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      fat: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
      snf: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
      ratePerLiter: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      invoiceAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      paymentMode: {
        type: DataTypes.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH'),
        allowNull: false,
        defaultValue: 'CREDIT',
      },
      status: {
        type: DataTypes.ENUM('DELIVERED', 'VERIFIED', 'SETTLED'),
        allowNull: false,
        defaultValue: 'DELIVERED',
      },
    },
    { tableName: 'milk_sales_logs', underscored: true }
  );

  MilkSalesLog.associate = (db) => {
    MilkSalesLog.belongsTo(db.Customer, { foreignKey: 'customer_id', as: 'customer' });
  };

  return MilkSalesLog;
};
