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

async function testGroupMember() {
  try {
    const pool = await sql.connect(config);
    console.log('🔌 Connecting to MSSQL Database to test Group Member insertion...');

    // 1. Fetch first Group and first User
    const groupRes = await pool.request().query(`SELECT TOP 1 GroupID, GroupName FROM dbo.Groups`);
    const userRes = await pool.request().query(`SELECT TOP 1 UserID, Username, DisplayName FROM dbo.Users`);

    const group = groupRes.recordset[0];
    const user = userRes.recordset[0];

    console.log('Group:', group);
    console.log('User:', user);

    if (group && user) {
      // Add member into dbo.UserGroups
      await pool.request()
        .input('groupId', sql.Int, group.GroupID)
        .input('userId', sql.Int, user.UserID)
        .input('role', sql.VarChar, 'MANAGER')
        .query(`
          MERGE dbo.UserGroups AS target
          USING (SELECT @groupId AS GroupID, @userId AS UserID) AS source
          ON (target.GroupID = source.GroupID AND target.UserID = source.UserID)
          WHEN MATCHED THEN
            UPDATE SET GroupRole = @role
          WHEN NOT MATCHED THEN
            INSERT (GroupID, UserID, GroupRole, CreatedBy)
            VALUES (@groupId, @userId, @role, 'SYSTEM');
        `);

      // Update User Department
      await pool.request()
        .input('userId', sql.Int, user.UserID)
        .input('dept', sql.NVarChar, group.GroupName)
        .query(`UPDATE dbo.Users SET Department = @dept WHERE UserID = @userId`);

      // Query Members (Without UserGroupID column)
      const membersRes = await pool.request()
        .input('groupId', sql.Int, group.GroupID)
        .query(`
          SELECT ug.GroupID, ug.UserID, u.Username, u.DisplayName, u.Department, ISNULL(ug.GroupRole, 'USER') AS GroupRole
          FROM dbo.UserGroups ug
          JOIN dbo.Users u ON ug.UserID = u.UserID
          WHERE ug.GroupID = @groupId
        `);

      console.log('✅ Members in Group:', membersRes.recordset);
    }

    process.exit(0);
  } catch (err: any) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

testGroupMember();
