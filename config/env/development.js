module.exports = {
  mysql: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    database: process.env.DB_NAME || 'shortener_dev',
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : 'root',
    // A fresh MySQL 8 server needs this for the first password login over TCP.
    dialectOptions: { allowPublicKeyRetrieval: true },
  },
};
