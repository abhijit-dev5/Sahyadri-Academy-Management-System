// const mysql = require('mysql2/promise');
// require('dotenv').config();

// const pool = mysql.createPool({
//   host: process.env.DB_HOST || 'localhost',
//   port: Number(process.env.DB_PORT || 3306),
//   user: process.env.DB_USER || 'root',
//   password: process.env.DB_PASSWORD || '',
//   database: process.env.DB_NAME || 'lda_ms',
//   waitForConnections: true,
//   connectionLimit: 10,
//   dateStrings: true,
// });



// module.exports = pool;

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'lda_ms',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
});

// Check database connection
pool.getConnection()
  .then(connection => {
    console.log('MySQL Database Connected Successfully!');
    connection.release();
  })
  .catch(error => {
    console.error('MySQL Database Connection Failed:', error.message);
  });

module.exports = pool;
