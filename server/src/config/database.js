const env = require('./env');

const sharedConfig = {
  username: env.db.user,
  password: env.db.pass,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  dialectOptions: {
    decimalNumbers: true,
  },
  define: {
    underscored: true,
    timestamps: true,
  },
};

module.exports = {
  development: {
    ...sharedConfig,
    logging: false,
  },
  test: {
    ...sharedConfig,
    logging: false,
  },
  production: {
    ...sharedConfig,
    logging: false,
  },
};
