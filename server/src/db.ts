import mssql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const config: mssql.config = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '*Adm@npt',
  server: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '1433'),
  database: process.env.DB_NAME || 'NPTSystemDB',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERT !== 'false',
  },
};

let pool: mssql.ConnectionPool | null = null;

export async function getDbPool(): Promise<mssql.ConnectionPool> {
  if (!pool) {
    pool = await mssql.connect(config);
    console.log(`Connected to MSSQL Database '${config.database}' at ${config.server}:${config.port} as user '${config.user}'`);
  }
  return pool;
}

export { mssql };
