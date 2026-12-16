'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('milk_procurement_logs', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      log_code: { type: Sequelize.STRING(40), allowNull: true, unique: true },
      log_date: { type: Sequelize.DATEONLY, allowNull: false },
      client_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'client_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      staff_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'staff_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      route_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'routes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      morning_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      morning_fat: { type: Sequelize.DECIMAL(4, 2), allowNull: true },
      morning_snf: { type: Sequelize.DECIMAL(4, 2), allowNull: true },
      evening_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      evening_fat: { type: Sequelize.DECIMAL(4, 2), allowNull: true },
      evening_snf: { type: Sequelize.DECIMAL(4, 2), allowNull: true },
      total_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      rate_per_liter: { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 42.5 },
      total_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('PENDING', 'VERIFIED', 'FLAGGED'),
        allowNull: false,
        defaultValue: 'VERIFIED',
      },
      offline_sync_id: { type: Sequelize.STRING(100), allowNull: true, unique: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addConstraint('milk_procurement_logs', {
      fields: ['log_date', 'client_id'],
      type: 'unique',
      name: 'uq_procurement_date_client',
    });
    await queryInterface.addIndex('milk_procurement_logs', ['log_date'], { name: 'idx_procurement_date' });
    await queryInterface.addIndex('milk_procurement_logs', ['route_id', 'log_date'], { name: 'idx_procurement_route_date' });

    await queryInterface.createTable('milk_sales_logs', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      sale_code: { type: Sequelize.STRING(40), allowNull: true, unique: true },
      sale_date: { type: Sequelize.DATEONLY, allowNull: false },
      customer_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      buyer_type: {
        type: Sequelize.ENUM('FACTORY', 'RETAIL_CUSTOMER'),
        allowNull: false,
      },
      channel: {
        type: Sequelize.ENUM('FACTORY_TANKER', 'DIRECT_RETAIL'),
        allowNull: false,
        defaultValue: 'DIRECT_RETAIL',
      },
      shift: {
        type: Sequelize.ENUM('MORNING', 'EVENING', 'FULL_DAY'),
        allowNull: false,
        defaultValue: 'FULL_DAY',
      },
      tanker_or_vehicle_no: { type: Sequelize.STRING(80), allowNull: true },
      dispatched_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      accepted_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      fat: { type: Sequelize.DECIMAL(4, 2), allowNull: true },
      snf: { type: Sequelize.DECIMAL(4, 2), allowNull: true },
      rate_per_liter: { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      invoice_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      payment_mode: {
        type: Sequelize.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH'),
        allowNull: false,
        defaultValue: 'CREDIT',
      },
      status: {
        type: Sequelize.ENUM('DELIVERED', 'VERIFIED', 'SETTLED'),
        allowNull: false,
        defaultValue: 'DELIVERED',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('milk_sales_logs', ['sale_date'], { name: 'idx_sales_date' });
    await queryInterface.addIndex('milk_sales_logs', ['customer_id', 'sale_date'], { name: 'idx_sales_cust_date' });
    await queryInterface.addIndex('milk_sales_logs', ['channel', 'sale_date'], { name: 'idx_sales_channel_date' });

    await queryInterface.createTable('shrinkage_reconciliations', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      recon_code: { type: Sequelize.STRING(40), allowNull: true, unique: true },
      recon_date: { type: Sequelize.DATEONLY, allowNull: false },
      route_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'routes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      procured_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      dispatched_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      accepted_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      variance_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      variance_percent: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      avg_rate: { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      loss_value: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('NORMAL', 'ALERT'),
        allowNull: false,
        defaultValue: 'NORMAL',
      },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addConstraint('shrinkage_reconciliations', {
      fields: ['recon_date', 'route_id'],
      type: 'unique',
      name: 'uq_shrinkage_date_route',
    });
    await queryInterface.addIndex('shrinkage_reconciliations', ['recon_date'], { name: 'idx_shrinkage_date' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('shrinkage_reconciliations');
    await queryInterface.dropTable('milk_sales_logs');
    await queryInterface.dropTable('milk_procurement_logs');
  },
};
