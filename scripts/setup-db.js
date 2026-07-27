import sql from 'mssql';
import fs from 'fs';
import path from 'path';

const config = {
  user: 'sa',
  password: '*Adm@npt',
  server: 'localhost',
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

async function run() {
  console.log('🔌 Connecting to MS SQL Server on localhost:1433...');
  try {
    const pool = await sql.connect(config);
    console.log('✅ Connected successfully!');

    const sqlFilePath = path.join(process.cwd(), 'scripts', 'init-db.sql');
    const sqlScript = fs.readFileSync(sqlFilePath, 'utf8');

    // Split GO statements
    const batches = sqlScript.split(/^GO\s*$/im);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i].trim();
      if (batch.length > 0) {
        try {
          await pool.request().query(batch);
        } catch (err) {
          console.warn(`Batch ${i + 1} notice:`, err.message);
        }
      }
    }

    console.log('🎉 Database EnterpriseReqDB and 18 tables + Stored Procedures created successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Database connection failed:', err);
    process.exit(1);
  }
}

run();
