const mysql = require('mysql2');

const pool = mysql.createPool(
  process.env.INSTANCE_CONNECTION_NAME
    ? {
        socketPath: `/cloudsql/${process.env.INSTANCE_CONNECTION_NAME}`,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
      }
    : {
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASS || 'password',
        database: process.env.DB_NAME || 'lapor_db',
        waitForConnections: true,
        connectionLimit: 10,
      }
);

module.exports = pool.promise();