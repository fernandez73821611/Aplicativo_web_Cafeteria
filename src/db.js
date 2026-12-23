const sql = require('mssql/msnodesqlv8');

// Autenticación de Windows: usa la cuenta que ejecuta Node, sin contraseña.
const connectionString =
  process.env.DB_CONNECTION_STRING ||
  'Driver={ODBC Driver 17 for SQL Server};Server=localhost,1433;Database=kohi_db;Trusted_Connection=yes;TrustServerCertificate=yes;';

const pool = new sql.ConnectionPool({ connectionString });
pool.on('error', (err) => console.error('Error en el pool de SQL Server:', err));

module.exports = { sql, pool };
