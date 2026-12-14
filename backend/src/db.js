const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'web_estilos',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  dateStrings: ['DATE'], // las fechas de turnos llegan como '2026-12-10', sin correrse por la zona horaria
});

module.exports = pool;
