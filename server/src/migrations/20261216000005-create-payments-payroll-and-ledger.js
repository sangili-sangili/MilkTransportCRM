'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('client_settlements', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      settlement_code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      client_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'client_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      cycle_type: {
        type: Sequelize.ENUM('FIFTEEN_DAY', 'THIRTY_DAY'),
        allowNull: false,
      },
      cycle_label: { type: Sequelize.STRING(60), allowNull: false },
      month_key: { type: Sequelize.STRING(10), allowNull: false },
      month_label: { type: Sequelize.STRING(40), allowNull: false },
      cycle_start_date: { type: Sequelize.DATEONLY, allowNull: false },
      cycle_end_date: { type: Sequelize.DATEONLY, allowNull: false },
      total_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      gross_milk_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      feed_deduction: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      loan_deduction: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      advance_deduction: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      transport_bonus: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      previous_pending_cleared: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      net_payable: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('PENDING', 'READY', 'PAID'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      payment_mode: {
        type: Sequelize.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: true,
      },
      paid_at: { type: Sequelize.DATEONLY, allowNull: true },
      utr_number: { type: Sequelize.STRING(80), allowNull: true },
      paid_with_settlement_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'client_settlements', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('client_settlements', ['client_id', 'month_key'], { name: 'idx_settlements_client_month' });
    await queryInterface.addIndex('client_settlements', ['status', 'cycle_end_date'], { name: 'idx_settlements_status_date' });

    await queryInterface.createTable('staff_payrolls', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      payroll_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      staff_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'staff_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      month_key: { type: Sequelize.STRING(10), allowNull: false },
      salary_start_date: { type: Sequelize.DATEONLY, allowNull: false },
      salary_end_date: { type: Sequelize.DATEONLY, allowNull: false },
      collected_liters: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      collection_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      base_salary: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      incentive_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      loan_deduction: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      advance_deduction: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      shortage_deduction: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      net_salary: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('PENDING', 'READY', 'PAID'),
        allowNull: false,
        defaultValue: 'READY',
      },
      payment_mode: {
        type: Sequelize.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: true,
      },
      paid_at: { type: Sequelize.DATEONLY, allowNull: true },
      utr_number: { type: Sequelize.STRING(80), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addConstraint('staff_payrolls', {
      fields: ['staff_id', 'month_key'],
      type: 'unique',
      name: 'uq_staff_payroll_month',
    });
    await queryInterface.addIndex('staff_payrolls', ['month_key', 'status'], { name: 'idx_payroll_month_status' });

    await queryInterface.createTable('customer_payments', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      customer_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      payment_date: { type: Sequelize.DATEONLY, allowNull: false },
      amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      payment_mode: {
        type: Sequelize.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: false,
        defaultValue: 'HAND_CASH',
      },
      reference_no: { type: Sequelize.STRING(80), allowNull: true },
      collected_by_staff_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'staff_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('customer_payments', ['customer_id', 'payment_date'], { name: 'idx_cust_pay_date' });

    await queryInterface.createTable('ledger_transactions', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      txn_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      txn_date: { type: Sequelize.DATEONLY, allowNull: false },
      account_name: { type: Sequelize.STRING(100), allowNull: false },
      payment_mode: {
        type: Sequelize.ENUM('CREDIT', 'BANK_UPI', 'HAND_CASH', 'ADJUSTMENT'),
        allowNull: false,
        defaultValue: 'BANK_UPI',
      },
      category: { type: Sequelize.STRING(80), allowNull: false },
      source_module: { type: Sequelize.STRING(80), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      type: {
        type: Sequelize.ENUM('CREDIT', 'DEBIT'),
        allowNull: false,
      },
      amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      status: {
        type: Sequelize.ENUM('CLEARED', 'PENDING'),
        allowNull: false,
        defaultValue: 'CLEARED',
      },
      reference_type: { type: Sequelize.STRING(50), allowNull: true },
      reference_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      created_by_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('ledger_transactions', ['txn_date', 'type'], { name: 'idx_ledger_date_type' });
    await queryInterface.addIndex('ledger_transactions', ['category', 'payment_mode'], { name: 'idx_ledger_cat_mode' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('ledger_transactions');
    await queryInterface.dropTable('customer_payments');
    await queryInterface.dropTable('staff_payrolls');
    await queryInterface.dropTable('client_settlements');
  },
};
