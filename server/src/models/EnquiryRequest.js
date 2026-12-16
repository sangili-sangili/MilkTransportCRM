module.exports = (sequelize, DataTypes) => {
  const EnquiryRequest = sequelize.define(
    'EnquiryRequest',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      enquiryCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      requestedAt: { type: DataTypes.DATEONLY, allowNull: false },
      requesterType: {
        type: DataTypes.ENUM('CLIENT', 'STAFF', 'CUSTOMER'),
        allowNull: false,
        defaultValue: 'CLIENT',
      },
      clientId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      staffId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      customerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      category: {
        type: DataTypes.ENUM('COW_FOOD', 'ADVANCE', 'LOAN', 'STAFF_EXPENSE', 'CUSTOMER_ENQUIRY'),
        allowNull: false,
      },
      feedDealerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      feedItemId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      packetCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      itemDetail: { type: DataTypes.TEXT, allowNull: false },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      cycleDeductionAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      deductionPlan: { type: DataTypes.STRING(150), allowNull: true },
      status: {
        type: DataTypes.ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      reviewedByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      reviewedAt: { type: DataTypes.DATE, allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'enquiry_requests', underscored: true }
  );

  EnquiryRequest.associate = (db) => {
    EnquiryRequest.belongsTo(db.ClientProfile, { foreignKey: 'client_id', as: 'client' });
    EnquiryRequest.belongsTo(db.StaffProfile, { foreignKey: 'staff_id', as: 'staff' });
    EnquiryRequest.belongsTo(db.Customer, { foreignKey: 'customer_id', as: 'customer' });
    EnquiryRequest.belongsTo(db.FeedDealer, { foreignKey: 'feed_dealer_id', as: 'feedDealer' });
    EnquiryRequest.belongsTo(db.FeedCatalogItem, { foreignKey: 'feed_item_id', as: 'feedItem' });
    EnquiryRequest.belongsTo(db.User, { foreignKey: 'reviewed_by_user_id', as: 'reviewedBy' });
    EnquiryRequest.hasOne(db.FeedDisbursement, { foreignKey: 'enquiry_id', as: 'feedDisbursement' });
    EnquiryRequest.hasOne(db.LoanFeedRecord, { foreignKey: 'enquiry_id', as: 'loanFeedRecord' });
  };

  return EnquiryRequest;
};
