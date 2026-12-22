// Must run before ./config/sequelize: the environment config is chosen when it loads.
require('./config/load-env')();

const { sequelize } = require('./config/sequelize');
// Ensure models are registered before sync
require('./api/models/Url');
const app = require('./config/express');

const port = parseInt(process.env.PORT, 10) || 3000;

function listen() {
  return new Promise((resolve, reject) => {
    // Express 5 passes a listen error, such as EADDRINUSE, to this callback.
    app.listen(port, (err) => (err ? reject(err) : resolve()));
  });
}

async function start() {
  await sequelize.authenticate();

  // Same default as config/env: an unset NODE_ENV is development.
  if ((process.env.NODE_ENV || 'development') === 'development') {
    await sequelize.sync();
  }

  await listen();
  console.log(`The server is running at localhost:${port}`);
}

// Sequelize wraps the driver error, and a host name that resolves to several addresses
// (localhost) fails with an AggregateError whose own message is empty.
function reasonOf(e) {
  const cause = e.original || e;
  const [first] = cause.errors || [];

  return cause.message || (first && first.message) || cause.code || e.name;
}

start().catch((e) => {
  console.error(`Unable to start: ${reasonOf(e)}`);
  process.exit(1);
});
