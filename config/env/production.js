// A missing value is a deployment error, not something to paper over with a default:
// a committed fallback password would be known to everyone.
function required(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Refusing to start in production.`,
    );
  }

  return value;
}

module.exports = {
  mysql: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    database: process.env.DB_NAME || 'shortener',
    username: required('DB_USER'),
    password: required('DB_PASSWORD'),
  },
};
