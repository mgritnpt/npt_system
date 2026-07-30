const mssql = require('mssql');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const config = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '*Adm@npt',
  server: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '1433'),
  database: 'master',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERT !== 'false',
  },
};

async function initDatabase() {
  console.log(`Connecting to SQL Server at ${config.server}:${config.port} as user '${config.user}'...`);
  try {
    const pool = await mssql.connect(config);
    console.log('Connected to SQL Server successfully!');

    const sqlScript = fs.readFileSync(path.join(__dirname, '../init_db.sql'), 'utf8');
    const batches = sqlScript.split(/^GO\s*$/m);

    for (let batch of batches) {
      const trimmed = batch.trim();
      if (trimmed) {
        console.log('Executing batch...');
        await pool.request().query(trimmed);
      }
    }

    console.log(`Database '${process.env.DB_NAME || 'NPTSystemDB'}' initialized successfully!`);
    await pool.close();
  } catch (err) {
    console.error('Error initializing database:', err);
    process.exit(1);
  }
}

initDatabase();
