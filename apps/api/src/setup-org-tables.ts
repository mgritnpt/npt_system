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

async function setupOrgTables() {
  try {
    const pool = await sql.connect(config);
    console.log('🔌 Connecting to MSSQL Database to set up GLPI Org Structure & Approval Chain tables...');

    // 1. Update/Ensure dbo.Groups Table Schema
    await pool.request().query(`
      IF OBJECT_ID('dbo.Groups', 'U') IS NULL
      BEGIN
        CREATE TABLE dbo.Groups (
          GroupID INT IDENTITY(1,1) PRIMARY KEY,
          GroupCode VARCHAR(50) NOT NULL UNIQUE,
          GroupName NVARCHAR(100) NOT NULL,
          ParentGroupID INT NULL,
          GroupType VARCHAR(20) DEFAULT 'DEPARTMENT',
          ManagerID INT NULL,
          DelegateID INT NULL,
          ADGroupDN NVARCHAR(255) NULL,
          Description NVARCHAR(255) NULL,
          IsActive BIT DEFAULT 1,
          CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
          CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
          UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
          UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
          RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
        );
      END
    `);

    // Add GroupCode, ManagerID, DelegateID, ParentGroupID columns to dbo.Groups if missing
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Groups') AND name = 'GroupCode')
      BEGIN
        ALTER TABLE dbo.Groups ADD GroupCode VARCHAR(50) NULL;
      END

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Groups') AND name = 'ManagerID')
      BEGIN
        ALTER TABLE dbo.Groups ADD ManagerID INT NULL;
      END

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Groups') AND name = 'DelegateID')
      BEGIN
        ALTER TABLE dbo.Groups ADD DelegateID INT NULL;
      END

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Groups') AND name = 'ParentGroupID')
      BEGIN
        ALTER TABLE dbo.Groups ADD ParentGroupID INT NULL;
      END

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Groups') AND name = 'GroupType')
      BEGIN
        ALTER TABLE dbo.Groups ADD GroupType VARCHAR(20) DEFAULT 'DEPARTMENT';
      END
    `);

    // 2. Update/Ensure dbo.UserGroups Table Schema (GLPI User, Manager, Delegate Roles)
    await pool.request().query(`
      IF OBJECT_ID('dbo.UserGroups', 'U') IS NULL
      BEGIN
        CREATE TABLE dbo.UserGroups (
          UserGroupID INT IDENTITY(1,1) PRIMARY KEY,
          GroupID INT NOT NULL FOREIGN KEY REFERENCES dbo.Groups(GroupID),
          UserID INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserID),
          GroupRole VARCHAR(20) NOT NULL DEFAULT 'USER',
          IsPrimary BIT DEFAULT 1,
          CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
          CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
          RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
          CONSTRAINT UQ_UserGroup_Key UNIQUE (GroupID, UserID)
        );
      END
    `);

    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.UserGroups') AND name = 'GroupRole')
      BEGIN
        ALTER TABLE dbo.UserGroups ADD GroupRole VARCHAR(20) NOT NULL DEFAULT 'USER';
      END

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.UserGroups') AND name = 'IsPrimary')
      BEGIN
        ALTER TABLE dbo.UserGroups ADD IsPrimary BIT DEFAULT 1;
      END
    `);

    // 3. Ensure dbo.ApprovalChains Table Schema
    await pool.request().query(`
      IF OBJECT_ID('dbo.ApprovalChains', 'U') IS NULL
      BEGIN
        CREATE TABLE dbo.ApprovalChains (
          ChainID INT IDENTITY(1,1) PRIMARY KEY,
          ModuleCode VARCHAR(50) NOT NULL,
          GroupID INT NULL FOREIGN KEY REFERENCES dbo.Groups(GroupID),
          StageOrder INT NOT NULL,
          ApproverType VARCHAR(30) NOT NULL,
          SpecificUserID INT NULL,
          RequireAll BIT DEFAULT 0,
          CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
          CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
          RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
        );
      END
    `);

    // 4. Seed Department Groups & Auto-assign Manager / Delegate / Users
    console.log('🌱 Seeding Department Groups (GLPI Org Structure)...');

    // Get UserIDs for kridsada.wo, administrator, it.test
    const userRes = await pool.request().query(`SELECT UserID, Username FROM dbo.Users`);
    const userMap: Record<string, number> = {};
    userRes.recordset.forEach((u: any) => {
      userMap[u.Username.toLowerCase()] = u.UserID;
    });

    const kridsadaId = userMap['kridsada.wo'] || userMap['administrator'] || 1;
    const adminId = userMap['administrator'] || kridsadaId;
    const itTestId = userMap['it.test'] || kridsadaId;

    const departmentGroups = [
      { code: 'GRP-IT', name: 'Information Technology (IT)', mgr: kridsadaId, del: adminId, desc: 'IT Infrastructure & Digital Transformation' },
      { code: 'GRP-FINANCE', name: 'Finance & Accounting', mgr: kridsadaId, del: adminId, desc: 'Corporate Financial Controls' },
      { code: 'GRP-HR', name: 'Human Resources (HR)', mgr: kridsadaId, del: adminId, desc: 'Human Capital & Employee Relations' },
      { code: 'GRP-OPS', name: 'Operations & Logistics', mgr: kridsadaId, del: adminId, desc: 'Supply Chain & Manufacturing' },
    ];

    for (const g of departmentGroups) {
      await pool.request()
        .input('code', sql.VarChar, g.code)
        .input('name', sql.NVarChar, g.name)
        .input('mgr', sql.Int, g.mgr)
        .input('del', sql.Int, g.del)
        .input('desc', sql.NVarChar, g.desc)
        .query(`
          MERGE dbo.Groups AS target
          USING (SELECT @name AS GroupName) AS source
          ON (target.GroupName = source.GroupName)
          WHEN MATCHED THEN
            UPDATE SET GroupCode = @code, ManagerID = @mgr, DelegateID = @del, Description = @desc, UpdatedDate = GETDATE()
          WHEN NOT MATCHED THEN
            INSERT (GroupCode, GroupName, GroupType, ManagerID, DelegateID, Description, CreatedBy, UpdatedBy)
            VALUES (@code, @name, 'DEPARTMENT', @mgr, @del, @desc, 'SYSTEM', 'SYSTEM');
        `);
    }

    // Link Users to Groups with Roles (GLPI User / Manager / Delegate roles)
    const itGroupRes = await pool.request().query(`SELECT GroupID FROM dbo.Groups WHERE GroupName LIKE '%Information Technology%' OR GroupCode = 'GRP-IT'`);
    const itGroupId = itGroupRes.recordset[0]?.GroupID;

    if (itGroupId) {
      // Kridsada as Manager
      await pool.request().query(`
        MERGE dbo.UserGroups AS target
        USING (SELECT ${itGroupId} AS GroupID, ${kridsadaId} AS UserID) AS source
        ON (target.GroupID = source.GroupID AND target.UserID = source.UserID)
        WHEN MATCHED THEN UPDATE SET GroupRole = 'MANAGER'
        WHEN NOT MATCHED THEN INSERT (GroupID, UserID, GroupRole, IsPrimary) VALUES (${itGroupId}, ${kridsadaId}, 'MANAGER', 1);
      `);

      // Admin as Delegate
      await pool.request().query(`
        MERGE dbo.UserGroups AS target
        USING (SELECT ${itGroupId} AS GroupID, ${adminId} AS UserID) AS source
        ON (target.GroupID = source.GroupID AND target.UserID = source.UserID)
        WHEN MATCHED THEN UPDATE SET GroupRole = 'DELEGATE'
        WHEN NOT MATCHED THEN INSERT (GroupID, UserID, GroupRole, IsPrimary) VALUES (${itGroupId}, ${adminId}, 'DELEGATE', 0);
      `);

      // it.test as General User
      if (itTestId) {
        await pool.request().query(`
          MERGE dbo.UserGroups AS target
          USING (SELECT ${itGroupId} AS GroupID, ${itTestId} AS UserID) AS source
          ON (target.GroupID = source.GroupID AND target.UserID = source.UserID)
          WHEN MATCHED THEN UPDATE SET GroupRole = 'USER'
          WHEN NOT MATCHED THEN INSERT (GroupID, UserID, GroupRole, IsPrimary) VALUES (${itGroupId}, ${itTestId}, 'USER', 1);
        `);
      }
    }

    console.log('🎉 Successfully created GLPI Org Structure & Approval Chain tables and seeded initial Department Groups!');
    process.exit(0);
  } catch (err: any) {
    console.error('❌ Error setting up Org Structure tables:', err);
    process.exit(1);
  }
}

setupOrgTables();
