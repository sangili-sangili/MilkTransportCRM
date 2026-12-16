module.exports = (sequelize, DataTypes) => {
  const ClientSettlement = sequelize.define(
    'ClientSettlement',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      settlementCode: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      clientId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      cycleType: { type: DataTypes.ENUM('FIFTEEN_DAY', 'THIRTY_DAY'), allowNull: false },
      cycleLabel: { type: DataTypes.STRING(60), allowNull: false },
      monthKey: { type: DataTypes.STRING(10), allowNull: false },
      monthLabel: { type: DataTypes.STRING(40), allowNull: false },
      cycleStartDate: { type: DataTypes.DATEONLY, allowNull: false },
      cycleEndDate: { type: DataTypes.DATEONLY, allowNull: false },
      totalLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      grossMilkAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      feedDeduction: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      loanDeduction: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      advanceDeduction: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      transportBonus: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      previousPendingCleared: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      netPayable: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: DataTypes.ENUM('PENDING', 'READY', 'PAID'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      paymentMode: {
        type: DataTypes.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: true,
      },
      paidAt: { type: DataTypes.DATEONLY, allowNull: true },
      utrNumber: { type: DataTypes.STRING(80), allowNull: true },
      paidWithSettlementId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    },
    { tableName: 'client_settlements', underscored: true }
  );

  ClientSettlement.associate = (db) => {
    ClientSettlement.belongsTo(db.ClientProfile, { foreignKey: 'client_id', as: 'client' });
    ClientSettlement.belongsTo(db.ClientSettlement, {
      foreignKey: 'paid_with_settlement_id',
      as: 'paidWithSettlement',
    });
    ClientSettlement.hasMany(db.ClientSettlement, {
      foreignKey: 'paid_with_settlement_id',
      as: 'clearedPendingCycles',
    });
  };

  return ClientSettlement;
};
