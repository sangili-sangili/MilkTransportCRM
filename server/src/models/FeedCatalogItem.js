module.exports = (sequelize, DataTypes) => {
  const FeedCatalogItem = sequelize.define(
    'FeedCatalogItem',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      dealerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      itemCode: { type: DataTypes.STRING(40), allowNull: true, unique: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      sku: { type: DataTypes.STRING(60), allowNull: true },
      unitLabel: { type: DataTypes.STRING(50), allowNull: false, defaultValue: '50kg Bag' },
      ratePerBag: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'feed_catalog_items', underscored: true }
  );

  FeedCatalogItem.associate = (db) => {
    FeedCatalogItem.belongsTo(db.FeedDealer, { foreignKey: 'dealer_id', as: 'dealer' });
    FeedCatalogItem.hasMany(db.EnquiryRequest, { foreignKey: 'feed_item_id', as: 'enquiries' });
    FeedCatalogItem.hasMany(db.FeedDisbursement, { foreignKey: 'feed_item_id', as: 'disbursements' });
    FeedCatalogItem.hasMany(db.LoanFeedRecord, { foreignKey: 'feed_item_id', as: 'loanFeedRecords' });
  };

  return FeedCatalogItem;
};
