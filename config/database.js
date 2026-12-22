require('./load-env')();

const environments = ['development', 'test', 'production'];

function toSequelizeCli(mysql) {
  return {
    username: mysql.username,
    password: mysql.password,
    database: mysql.database,
    host: mysql.host,
    port: mysql.port,
    dialect: 'mysql',
    dialectOptions: mysql.dialectOptions,
  };
}

// Getters, so only the environment the CLI asks for is loaded: the production file
// throws when its required variables are missing, which must not break a development run.
module.exports = {};
environments.forEach((name) => {
  Object.defineProperty(module.exports, name, {
    enumerable: true,
    get: () => toSequelizeCli(require(`./env/${name}`).mysql),
  });
});
