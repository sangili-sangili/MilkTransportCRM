'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('system_settings', 'company_logo', {
      type: Sequelize.TEXT('long'),
      allowNull: true,
      after: 'company_address',
    });
    await queryInterface.addColumn('system_settings', 'company_phone', {
      type: Sequelize.STRING(30),
      allowNull: true,
      after: 'company_logo',
    });
    await queryInterface.addColumn('system_settings', 'company_email', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'company_phone',
    });
    await queryInterface.addColumn('system_settings', 'smtp_host', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'retail_inhouse_rate_per_liter',
    });
    await queryInterface.addColumn('system_settings', 'smtp_port', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      defaultValue: 587,
      after: 'smtp_host',
    });
    await queryInterface.addColumn('system_settings', 'smtp_user', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'smtp_port',
    });
    await queryInterface.addColumn('system_settings', 'smtp_pass', {
      type: Sequelize.STRING(255),
      allowNull: true,
      after: 'smtp_user',
    });
    await queryInterface.addColumn('system_settings', 'smtp_from_email', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'smtp_pass',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('system_settings', 'smtp_from_email');
    await queryInterface.removeColumn('system_settings', 'smtp_pass');
    await queryInterface.removeColumn('system_settings', 'smtp_user');
    await queryInterface.removeColumn('system_settings', 'smtp_port');
    await queryInterface.removeColumn('system_settings', 'smtp_host');
    await queryInterface.removeColumn('system_settings', 'company_email');
    await queryInterface.removeColumn('system_settings', 'company_phone');
    await queryInterface.removeColumn('system_settings', 'company_logo');
  },
};
