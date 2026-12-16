const { Sequelize } = require('sequelize');
const env = require('./env');
const databaseConfig = require('./database');

const currentConfig = databaseConfig[env.nodeEnv] || databaseConfig.development;

const sequelize = new Sequelize(
  currentConfig.database,
  currentConfig.username,
  currentConfig.password,
  currentConfig
);

async function connectDB() {
  await sequelize.authenticate();
  console.log(`MySQL connected: ${currentConfig.host}:${currentConfig.port}/${currentConfig.database}`);
}

module.exports = { sequelize, connectDB };
