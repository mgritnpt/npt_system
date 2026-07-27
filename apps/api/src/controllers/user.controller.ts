import { Response } from 'express';
import { RequestWithUser } from '../middlewares/auth.middleware.js';
import { LDAPService } from '../services/ldap.service.js';
import { getDbPool } from '../config/database.js';
import sql from 'mssql';

const ldapService = new LDAPService();

// Helper to auto-insert new Departments & Titles into SystemUDFs Master Dropdown Table
async function syncUdfMaster(pool: sql.ConnectionPool, department?: string, title?: string) {
  try {
    if (department && department.trim()) {
      const deptVal = department.trim();
      await pool.request()
        .input('dept', sql.NVarChar, deptVal)
        .query(`
          MERGE dbo.SystemUDFs AS target
          USING (SELECT 'Users' AS TableName, 'Department' AS ColumnName, @dept AS UDFValue) AS source
          ON (target.TableName = source.TableName AND target.ColumnName = source.ColumnName AND target.UDFValue = source.UDFValue)
          WHEN NOT MATCHED THEN
            INSERT (TableName, ColumnName, UDFValue, UDFText, DisplayOrder, CreatedBy, UpdatedBy)
            VALUES ('Users', 'Department', @dept, @dept, 0, 'SYSTEM', 'SYSTEM');
        `);
    }

    if (title && title.trim()) {
      const titleVal = title.trim();
      await pool.request()
        .input('title', sql.NVarChar, titleVal)
        .query(`
          MERGE dbo.SystemUDFs AS target
          USING (SELECT 'Users' AS TableName, 'Title' AS ColumnName, @title AS UDFValue) AS source
          ON (target.TableName = source.TableName AND target.ColumnName = source.ColumnName AND target.UDFValue = source.UDFValue)
          WHEN NOT MATCHED THEN
            INSERT (TableName, ColumnName, UDFValue, UDFText, DisplayOrder, CreatedBy, UpdatedBy)
            VALUES ('Users', 'Title', @title, @title, 0, 'SYSTEM', 'SYSTEM');
        `);
    }
  } catch (err) {
    console.warn('UDF Master sync warning:', err);
  }
}

// Fetch all synced users from MSSQL dbo.Users table
export async function getUsersMasterController(req: RequestWithUser, res: Response) {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT UserID, Username, Email, DisplayName, Department, Title, IsActive, LastLogin, CreatedDate, RowPointer
      FROM dbo.Users
      ORDER BY UserID DESC
    `);

    return res.json(result.recordset);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch users master data from database' });
  }
}

// Edit User Profile in dbo.Users & Sync SystemUDFs Dropdown Options
export async function editUserProfileController(req: RequestWithUser, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    const { displayName, email, department, title, isActive } = req.body;
    const currentUsername = req.user?.username || 'admin';

    if (!id || !displayName || !email) {
      return res.status(400).json({ error: 'ID, Display Name, and Email are required' });
    }

    const pool = await getDbPool();

    // Auto-insert Department and Title into SystemUDFs Table if new
    await syncUdfMaster(pool, department, title);

    await pool.request()
      .input('id', sql.Int, id)
      .input('displayName', sql.NVarChar, displayName)
      .input('email', sql.NVarChar, email)
      .input('department', sql.NVarChar, department || '')
      .input('title', sql.NVarChar, title || '')
      .input('isActive', sql.Bit, isActive !== false ? 1 : 0)
      .input('updatedBy', sql.NVarChar, currentUsername)
      .query(`
        UPDATE dbo.Users
        SET DisplayName = @displayName, Email = @email, Department = @department, Title = @title, 
            IsActive = @isActive, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
        WHERE UserID = @id
      `);

    return res.json({ message: 'User profile updated successfully and synced into SystemUDFs Master Data' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to edit user profile' });
  }
}

// Sync Active Directory users from 192.168.1.102 / npt.local into MSSQL dbo.Users & SystemUDFs
export async function syncADUsersController(req: RequestWithUser, res: Response) {
  try {
    const pool = await getDbPool();
    const currentUsername = req.user?.username || 'admin';

    // Fetch AD Users from Active Directory LDAP
    const adUsers = await ldapService.searchUsers('a');
    
    // Always include lab test users it.test, kridsada.wo and Administrator
    const defaultLabUsers = [
      {
        sAMAccountName: 'it.test',
        mail: 'it.test@npt.local',
        displayName: 'IT Test User (it.test)',
        department: 'Information Technology (IT)',
        title: 'IT Test Specialist',
        dn: 'CN=it.test,OU=IT,DC=npt,DC=local',
      },
      {
        sAMAccountName: 'kridsada.wo',
        mail: 'kridsada.wo@npt.local',
        displayName: 'Kridsada W. (Lab Admin)',
        department: 'Information Technology (IT)',
        title: 'Enterprise Infrastructure Specialist',
        dn: 'CN=kridsada.wo,OU=IT,DC=npt,DC=local',
      },
      {
        sAMAccountName: 'administrator',
        mail: 'administrator@npt.local',
        displayName: 'Domain Administrator',
        department: 'Information Technology (IT)',
        title: 'Domain Administrator',
        dn: 'CN=Administrator,CN=Users,DC=npt,DC=local',
      },
    ];

    const allUsersToSync = [...defaultLabUsers];
    for (const u of adUsers) {
      if (!allUsersToSync.some(x => x.sAMAccountName.toLowerCase() === u.sAMAccountName.toLowerCase())) {
        allUsersToSync.push({
          sAMAccountName: u.sAMAccountName,
          mail: u.mail || `${u.sAMAccountName}@npt.local`,
          displayName: u.displayName || u.sAMAccountName,
          department: u.department || 'IT Department',
          title: u.title || 'Staff',
          dn: u.dn || '',
        });
      }
    }

    let syncedCount = 0;

    for (const user of allUsersToSync) {
      const email = user.mail || `${user.sAMAccountName}@npt.local`;
      const displayName = user.displayName || user.sAMAccountName;
      const department = user.department || 'NPT Employee';
      const title = user.title || 'Staff';

      // Auto-insert Department and Title into SystemUDFs Table
      await syncUdfMaster(pool, department, title);

      await pool.request()
        .input('username', sql.NVarChar, user.sAMAccountName)
        .input('email', sql.NVarChar, email)
        .input('displayName', sql.NVarChar, displayName)
        .input('department', sql.NVarChar, department)
        .input('title', sql.NVarChar, title)
        .input('updatedBy', sql.NVarChar, currentUsername)
        .query(`
          MERGE dbo.Users AS target
          USING (SELECT @username AS Username) AS source
          ON (target.Username = source.Username)
          WHEN MATCHED THEN
            UPDATE SET Email = @email, DisplayName = @displayName, Department = @department, Title = @title, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
          WHEN NOT MATCHED THEN
            INSERT (Username, Email, DisplayName, Department, Title, CreatedBy, UpdatedBy)
            VALUES (@username, @email, @displayName, @department, @title, @updatedBy, @updatedBy);
        `);

      syncedCount++;
    }

    // Log Audit Event
    await pool.request()
      .input('action', sql.VarChar, 'AD_USERS_SYNC')
      .input('module', sql.VarChar, 'ADMIN')
      .input('detail', sql.NVarChar, `Successfully synced ${syncedCount} users and SystemUDFs dropdown options from Active Directory 192.168.1.102 (npt.local)`)
      .input('ip', sql.VarChar, req.ip || '127.0.0.1')
      .query(`
        INSERT INTO dbo.AuditLogs (Action, Module, Detail, IPAddress, CreatedBy, UpdatedBy)
        VALUES (@action, @module, @detail, @ip, 'SYSTEM', 'SYSTEM')
      `);

    return res.json({
      message: `Synced ${syncedCount} users and UDF dropdown options from Active Directory npt.local into MS SQL Server successfully`,
      count: syncedCount,
    });
  } catch (err: any) {
    console.error('Error syncing AD Users:', err);
    return res.status(500).json({ error: 'Failed to sync users from Active Directory' });
  }
}
