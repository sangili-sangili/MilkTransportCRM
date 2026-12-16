module.exports = (sequelize, DataTypes) => {
  const LedgerTransaction = sequelize.define(
    'LedgerTransaction',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      txnCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      txnDate: { type: DataTypes.DATEONLY, allowNull: false },
      accountName: { type: DataTypes.STRING(100), allowNull: false },
      paymentMode: {
        type: DataTypes.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: false,
        defaultValue: 'BANK_UPI',
      },
      category: { type: DataTypes.STRING(80), allowNull: false },
      sourceModule: { type: DataTypes.STRING(80), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      type: { type: DataTypes.ENUM('CREDIT', 'DEBIT'), allowNull: false },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      status: { type: DataTypes.ENUM('CLEARED', 'PENDING'), allowNull: false, defaultValue: 'CLEARED' },
      referenceType: { type: DataTypes.STRING(50), allowNull: true },
      referenceId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      createdByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    },
    { tableName: 'ledger_transactions', underscored: true }
  );

  LedgerTransaction.associate = (db) => {
    LedgerTransaction.belongsTo(db.User, { foreignKey: 'created_by_user_id', as: 'createdBy' });
  };

  return LedgerTransaction;
};
