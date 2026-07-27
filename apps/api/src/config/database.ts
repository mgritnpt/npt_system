import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

let dbUser = process.env.DB_USER || 'ittest';
let dbDomain = process.env.DB_DOMAIN || 'NPT';

// If DB_USER is provided in format "DOMAIN\username", parse domain & user
if (dbUser.includes('\\')) {
  const parts = dbUser.split('\\');
  dbDomain = dbDomain || parts[0];
  dbUser = parts[1];
}

export const dbConfig: sql.config = {
  user: dbUser,
  password: process.env.DB_PASSWORD || '',
  server: process.env.DB_SERVER || '172.12.21.11',
  database: process.env.DB_NAME || 'NPT_App_Dev',
  port: parseInt(process.env.DB_PORT || '1433', 10),
  domain: dbDomain || undefined, // Top-level property for NTLM / Windows Authentication
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: true,
  },
  pool: {
    max: 20,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool: sql.ConnectionPool | null = null;

export async function getDbPool(): Promise<sql.ConnectionPool> {
  if (!pool) {
    try {
      pool = await sql.connect(dbConfig);
      console.log(`✅ Connected to MS SQL Server successfully (Server: ${dbConfig.server}, DB: ${dbConfig.database}, Auth: ${dbDomain ? `Windows Domain (${dbDomain}\\${dbUser})` : `SQL Auth (${dbUser})`})`);
    } catch (err) {
      console.error('❌ Failed to connect to MS SQL Server:', err);
      throw err;
    }
  }
  return pool;
}
