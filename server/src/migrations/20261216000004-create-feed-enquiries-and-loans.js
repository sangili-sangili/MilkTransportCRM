'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('feed_dealers', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      dealer_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      dealer_name: { type: Sequelize.STRING(150), allowNull: false },
      location: { type: Sequelize.STRING(150), allowNull: true },
      phone: { type: Sequelize.STRING(30), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('feed_catalog_items', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      dealer_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'feed_dealers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      item_code: { type: Sequelize.STRING(40), allowNull: true, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      sku: { type: Sequelize.STRING(60), allowNull: true },
      unit_label: { type: Sequelize.STRING(50), allowNull: false, defaultValue: '50kg Bag' },
      rate_per_bag: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('feed_catalog_items', ['dealer_id'], { name: 'idx_feed_items_dealer' });

    await queryInterface.createTable('enquiry_requests', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      enquiry_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      requested_at: { type: Sequelize.DATEONLY, allowNull: false },
      requester_type: {
        type: Sequelize.ENUM('CLIENT', 'STAFF', 'CUSTOMER'),
        allowNull: false,
        defaultValue: 'CLIENT',
      },
      client_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'client_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      staff_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'staff_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      customer_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      category: {
        type: Sequelize.ENUM('COW_FOOD', 'ADVANCE', 'LOAN', 'STAFF_EXPENSE', 'CUSTOMER_ENQUIRY'),
        allowNull: false,
      },
      feed_dealer_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'feed_dealers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      feed_item_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'feed_catalog_items', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      packet_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      item_detail: { type: Sequelize.TEXT, allowNull: false },
      amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      cycle_deduction_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      deduction_plan: { type: Sequelize.STRING(150), allowNull: true },
      status: {
        type: Sequelize.ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      reviewed_by_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('enquiry_requests', ['status', 'category'], { name: 'idx_enq_status_cat' });
    await queryInterface.addIndex('enquiry_requests', ['requested_at'], { name: 'idx_enq_requested_at' });

    await queryInterface.createTable('feed_disbursements', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      disburse_date: { type: Sequelize.DATEONLY, allowNull: false },
      client_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'client_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      dealer_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'feed_dealers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      feed_item_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'feed_catalog_items', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      route_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'routes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      bags: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      unit_price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      total_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      enquiry_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        unique: true,
        references: { model: 'enquiry_requests', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      note: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('feed_disbursements', ['client_id', 'disburse_date'], { name: 'idx_feed_disb_client_date' });
    await queryInterface.addIndex('feed_disbursements', ['dealer_id'], { name: 'idx_feed_disb_dealer' });

    await queryInterface.createTable('loan_feed_records', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      record_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      issue_date: { type: Sequelize.DATEONLY, allowNull: false },
      party_type: {
        type: Sequelize.ENUM('CLIENT', 'STAFF'),
        allowNull: false,
      },
      client_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'client_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      staff_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'staff_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      dealer_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'feed_dealers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      feed_item_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'feed_catalog_items', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      category: {
        type: Sequelize.ENUM('COW_FOOD', 'LOAN', 'ADVANCE', 'STAFF_LOAN', 'STAFF_ADVANCE'),
        allowNull: false,
      },
      item_detail: { type: Sequelize.TEXT, allowNull: false },
      packet_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unit_price: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      total_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      cycle_deduction_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      recovered_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      pending_balance: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      settlement_mode: {
        type: Sequelize.ENUM('CYCLE_DEDUCTION', 'SALARY_DEDUCTION', 'DIRECT_CASH'),
        allowNull: false,
        defaultValue: 'CYCLE_DEDUCTION',
      },
      status: {
        type: Sequelize.ENUM('ACTIVE', 'PARTIAL', 'CLOSED'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      enquiry_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        unique: true,
        references: { model: 'enquiry_requests', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('loan_feed_records', ['party_type', 'status'], { name: 'idx_loan_party_status' });
    await queryInterface.addIndex('loan_feed_records', ['client_id'], { name: 'idx_loan_client' });
    await queryInterface.addIndex('loan_feed_records', ['staff_id'], { name: 'idx_loan_staff' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('loan_feed_records');
    await queryInterface.dropTable('feed_disbursements');
    await queryInterface.dropTable('enquiry_requests');
    await queryInterface.dropTable('feed_catalog_items');
    await queryInterface.dropTable('feed_dealers');
  },
};
