'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('customers', 'is_main_factory', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      after: 'buyer_type',
    });

    await queryInterface.sequelize.query(
      "UPDATE customers SET is_main_factory = 1 WHERE customer_code = 'CU-201' AND buyer_type = 'FACTORY'"
    );
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('customers', 'is_main_factory');
  },
};
