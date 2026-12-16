module.exports = (sequelize, DataTypes) => {
  const LoanFeedRecord = sequelize.define(
    'LoanFeedRecord',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      recordCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      issueDate: { type: DataTypes.DATEONLY, allowNull: false },
      partyType: { type: DataTypes.ENUM('CLIENT', 'STAFF'), allowNull: false },
      clientId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      staffId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      dealerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      feedItemId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      category: {
        type: DataTypes.ENUM('COW_FOOD', 'LOAN', 'ADVANCE', 'STAFF_LOAN', 'STAFF_ADVANCE'),
        allowNull: false,
      },
      itemDetail: { type: DataTypes.TEXT, allowNull: false },
      packetCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      cycleDeductionAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      recoveredAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      pendingBalance: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      settlementMode: {
        type: DataTypes.ENUM('CYCLE_DEDUCTION', 'SALARY_DEDUCTION', 'DIRECT_CASH'),
        allowNull: false,
        defaultValue: 'CYCLE_DEDUCTION',
      },
      status: {
        type: DataTypes.ENUM('ACTIVE', 'PARTIAL', 'CLOSED'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      enquiryId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, unique: true },
    },
    { tableName: 'loan_feed_records', underscored: true }
  );

  LoanFeedRecord.associate = (db) => {
    LoanFeedRecord.belongsTo(db.ClientProfile, { foreignKey: 'client_id', as: 'client' });
    LoanFeedRecord.belongsTo(db.StaffProfile, { foreignKey: 'staff_id', as: 'staff' });
    LoanFeedRecord.belongsTo(db.FeedDealer, { foreignKey: 'dealer_id', as: 'dealer' });
    LoanFeedRecord.belongsTo(db.FeedCatalogItem, { foreignKey: 'feed_item_id', as: 'feedItem' });
    LoanFeedRecord.belongsTo(db.EnquiryRequest, { foreignKey: 'enquiry_id', as: 'enquiry' });
  };

  return LoanFeedRecord;
};
