module.exports = (sequelize, DataTypes) => {
  const FeedDisbursement = sequelize.define(
    'FeedDisbursement',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      disburseDate: { type: DataTypes.DATEONLY, allowNull: false },
      clientId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      dealerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      feedItemId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      routeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      bags: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      enquiryId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, unique: true },
      note: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'feed_disbursements', underscored: true }
  );

  FeedDisbursement.associate = (db) => {
    FeedDisbursement.belongsTo(db.ClientProfile, { foreignKey: 'client_id', as: 'client' });
    FeedDisbursement.belongsTo(db.FeedDealer, { foreignKey: 'dealer_id', as: 'dealer' });
    FeedDisbursement.belongsTo(db.FeedCatalogItem, { foreignKey: 'feed_item_id', as: 'feedItem' });
    FeedDisbursement.belongsTo(db.Route, { foreignKey: 'route_id', as: 'route' });
    FeedDisbursement.belongsTo(db.EnquiryRequest, { foreignKey: 'enquiry_id', as: 'enquiry' });
  };

  return FeedDisbursement;
};
