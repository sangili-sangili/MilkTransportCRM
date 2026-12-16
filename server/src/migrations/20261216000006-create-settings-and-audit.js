'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('system_settings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: false, primaryKey: true, defaultValue: 1 },
      company_name: { type: Sequelize.STRING(150), allowNull: false, defaultValue: 'MilkTransportCRM' },
      company_address: { type: Sequelize.TEXT, allowNull: true },
      default_cycle: {
        type: Sequelize.ENUM('FIFTEEN_DAY', 'THIRTY_DAY'),
        allowNull: false,
        defaultValue: 'FIFTEEN_DAY',
      },
      first_cycle_end_day: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 15 },
      payout_grace_days: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 2 },
      auto_deduct_feed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      auto_deduct_loans: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      max_advance_percent_of_cycle_milk: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 40 },
      shrinkage_alert_threshold_percent: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 1.8 },
      client_inhouse_rate_per_liter: { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 42.5 },
      retail_inhouse_rate_per_liter: { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 54.0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('rate_chart_tiers', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      min_fat: { type: Sequelize.DECIMAL(4, 2), allowNull: false },
      max_fat: { type: Sequelize.DECIMAL(4, 2), allowNull: false },
      min_snf: { type: Sequelize.DECIMAL(4, 2), allowNull: false },
      base_rate: { type: Sequelize.DECIMAL(8, 2), allowNull: false },
      incentive_per_decimal_fat: { type: Sequelize.DECIMAL(6, 2), allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('audit_logs', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      entity_type: { type: Sequelize.STRING(80), allowNull: false },
      entity_id: { type: Sequelize.STRING(60), allowNull: false },
      action: { type: Sequelize.STRING(40), allowNull: false },
      edited_by_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      old_value: { type: Sequelize.JSON, allowNull: true },
      new_value: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('audit_logs', ['entity_type', 'entity_id'], { name: 'idx_audit_entity' });
    await queryInterface.addIndex('audit_logs', ['created_at'], { name: 'idx_audit_created_at' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('audit_logs');
    await queryInterface.dropTable('rate_chart_tiers');
    await queryInterface.dropTable('system_settings');
  },
};
