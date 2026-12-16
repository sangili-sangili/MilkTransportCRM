module.exports = (sequelize, DataTypes) => {
  const Customer = sequelize.define(
    'Customer',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      customerCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      buyerType: {
        type: DataTypes.ENUM('FACTORY', 'RETAIL_CUSTOMER'),
        allowNull: false,
        defaultValue: 'RETAIL_CUSTOMER',
      },
      isMainFactory: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      dailyCommitmentL: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      factoryRatePerLiter: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
      creditTerms: { type: DataTypes.STRING(50), allowNull: false, defaultValue: '15 Days' },
      creditLimit: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      outstandingReceivable: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      gstNumber: { type: DataTypes.STRING(30), allowNull: true },
      address: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      isPaused: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      accountNumber: { type: DataTypes.STRING(50), allowNull: true },
      bankName: { type: DataTypes.STRING(100), allowNull: true },
      ifscCode: { type: DataTypes.STRING(20), allowNull: true },
    },
    { tableName: 'customers', underscored: true }
  );

  Customer.associate = (db) => {
    Customer.hasMany(db.MilkSalesLog, { foreignKey: 'customer_id', as: 'salesLogs' });
    Customer.hasMany(db.EnquiryRequest, { foreignKey: 'customer_id', as: 'enquiries' });
    Customer.hasMany(db.CustomerPayment, { foreignKey: 'customer_id', as: 'payments' });
  };

  return Customer;
};
