const Sequelize = require('sequelize');

const config = require('./env');

const sequelize = new Sequelize(
  config.mysql.database,
  config.mysql.username,
  config.mysql.password,
  {
    host: config.mysql.host,
    port: config.mysql.port,
    dialect: 'mysql',
    dialectOptions: config.mysql.dialectOptions,
    logging: false,
  },
);

module.exports = { sequelize, Sequelize };
