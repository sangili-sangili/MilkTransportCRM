'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('routes', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      vehicle_no: { type: Sequelize.STRING(50), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('staff_profiles', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      staff_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      joined_date: { type: Sequelize.DATEONLY, allowNull: false },
      base_salary: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      commission_per_liter: { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      aadhaar_number: { type: Sequelize.STRING(30), allowNull: true },
      pan_number: { type: Sequelize.STRING(20), allowNull: true },
      driving_license: { type: Sequelize.STRING(50), allowNull: true },
      emergency_contact: { type: Sequelize.STRING(120), allowNull: true },
      address: { type: Sequelize.TEXT, allowNull: true },
      account_number: { type: Sequelize.STRING(50), allowNull: true },
      bank_name: { type: Sequelize.STRING(100), allowNull: true },
      ifsc_code: { type: Sequelize.STRING(20), allowNull: true },
      upi_id: { type: Sequelize.STRING(100), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('staff_routes', {
      staff_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'staff_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      route_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'routes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
    });

    await queryInterface.createTable('client_profiles', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      client_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      farmer_code: { type: Sequelize.STRING(40), allowNull: true, unique: true },
      village: { type: Sequelize.STRING(120), allowNull: true },
      route_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'routes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      assigned_staff_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'staff_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      cows_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      cycle_type: {
        type: Sequelize.ENUM('FIFTEEN_DAY', 'THIRTY_DAY'),
        allowNull: false,
        defaultValue: 'FIFTEEN_DAY',
      },
      avg_daily_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      rate_per_liter: { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 42.5 },
      active_balance: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      qr_code_token: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      aadhaar_number: { type: Sequelize.STRING(30), allowNull: true },
      address: { type: Sequelize.TEXT, allowNull: true },
      account_number: { type: Sequelize.STRING(50), allowNull: true },
      bank_name: { type: Sequelize.STRING(100), allowNull: true },
      ifsc_code: { type: Sequelize.STRING(20), allowNull: true },
      upi_id: { type: Sequelize.STRING(100), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('client_profiles', ['route_id'], { name: 'idx_clients_route' });
    await queryInterface.addIndex('client_profiles', ['assigned_staff_id'], { name: 'idx_clients_staff' });

    await queryInterface.createTable('customers', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      customer_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      buyer_type: {
        type: Sequelize.ENUM('FACTORY', 'RETAIL_CUSTOMER'),
        allowNull: false,
        defaultValue: 'RETAIL_CUSTOMER',
      },
      phone: { type: Sequelize.STRING(30), allowNull: true },
      daily_commitment_l: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      factory_rate_per_liter: { type: Sequelize.DECIMAL(8, 2), allowNull: true },
      credit_terms: { type: Sequelize.STRING(50), allowNull: false, defaultValue: '15 Days' },
      credit_limit: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      outstanding_receivable: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      gst_number: { type: Sequelize.STRING(30), allowNull: true },
      address: { type: Sequelize.TEXT, allowNull: true },
      status: {
        type: Sequelize.ENUM('ACTIVE', 'INACTIVE'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      is_paused: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      account_number: { type: Sequelize.STRING(50), allowNull: true },
      bank_name: { type: Sequelize.STRING(100), allowNull: true },
      ifsc_code: { type: Sequelize.STRING(20), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('customers', ['buyer_type', 'status'], { name: 'idx_customers_type_status' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('customers');
    await queryInterface.dropTable('client_profiles');
    await queryInterface.dropTable('staff_routes');
    await queryInterface.dropTable('staff_profiles');
    await queryInterface.dropTable('routes');
  },
};
