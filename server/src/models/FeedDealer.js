module.exports = (sequelize, DataTypes) => {
  const FeedDealer = sequelize.define(
    'FeedDealer',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      dealerCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      dealerName: { type: DataTypes.STRING(150), allowNull: false },
      location: { type: DataTypes.STRING(150), allowNull: true },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'feed_dealers', underscored: true }
  );

  FeedDealer.associate = (db) => {
    FeedDealer.hasMany(db.FeedCatalogItem, { foreignKey: 'dealer_id', as: 'foods' });
    FeedDealer.hasMany(db.EnquiryRequest, { foreignKey: 'feed_dealer_id', as: 'enquiries' });
    FeedDealer.hasMany(db.FeedDisbursement, { foreignKey: 'dealer_id', as: 'disbursements' });
    FeedDealer.hasMany(db.LoanFeedRecord, { foreignKey: 'dealer_id', as: 'loanFeedRecords' });
  };

  return FeedDealer;
};
