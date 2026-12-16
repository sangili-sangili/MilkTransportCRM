module.exports = (sequelize, DataTypes) => {
  const StaffRoute = sequelize.define(
    'StaffRoute',
    {
      staffId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, primaryKey: true },
      routeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, primaryKey: true },
    },
    { tableName: 'staff_routes', underscored: true, timestamps: false }
  );

  return StaffRoute;
};
