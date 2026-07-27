import sql from 'mssql';

const config = {
  user: 'sa',
  password: '*Adm@npt',
  server: 'localhost',
  port: 1433,
  database: 'EnterpriseReqDB',
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

async function verify() {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE'");
    console.log('✅ Connected to EnterpriseReqDB! Tables created:', result.recordset.map((r: any) => r.TABLE_NAME));
    
    // Test Stored Procedure sp_GetNextRunningNumber
    const spResult = await pool.request()
      .input('TableName', sql.VarChar, 'Requests')
      .input('ColumnName', sql.VarChar, 'RequestNo')
      .input('RequestedBy', sql.NVarChar, 'admin')
      .output('FormattedNo', sql.VarChar(50))
      .execute('dbo.sp_GetNextRunningNumber');

    console.log('⚡ Test Stored Procedure sp_GetNextRunningNumber generated output key:', spResult.output.FormattedNo || spResult.recordset[0]?.NextRunningNumber);
    process.exit(0);
  } catch (err: any) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

verify();
