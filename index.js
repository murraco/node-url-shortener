// Must run before ./config/sequelize: the environment config is chosen when it loads.
require('./config/load-env')();

const { sequelize } = require('./config/sequelize');
// Ensure models are registered before sync
require('./api/models/Url');
const app = require('./config/express');

async function start() {
  await sequelize.authenticate();

  // Same default as config/env: an unset NODE_ENV is development.
  if ((process.env.NODE_ENV || 'development') === 'development') {
    await sequelize.sync();
  }

  const port = parseInt(process.env.PORT, 10) || 3000;
  app.listen(port, () => {
    console.log(`The server is running at localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
