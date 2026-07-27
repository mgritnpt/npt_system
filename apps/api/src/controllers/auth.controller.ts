import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { LDAPService } from '../services/ldap.service.js';
import { getDbPool } from '../config/database.js';
import sql from 'mssql';

const ldapService = new LDAPService();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-2026';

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

export async function loginController(req: Request, res: Response) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const cleanUser = username.trim();

  try {
    // 1. Authenticate via LDAP / Active Directory (192.168.1.102:389)
    const isAuthenticated = await ldapService.authenticate(cleanUser, password);
    if (!isAuthenticated) {
      return res.status(401).json({ error: 'Invalid LDAP credentials or domain password' });
    }

    // 2. Fetch or Auto-Provision Rich AD Profile Attributes
    const adProfile = await ldapService.getUserProfile(cleanUser);
    const email = adProfile?.mail || `${cleanUser}@npt.local`;
    const displayName = adProfile?.displayName || cleanUser;
    const department = adProfile?.department || 'Information Technology (IT)';
    const title = adProfile?.title || 'Domain User';

    // 3. Sync Department & Title into SystemUDFs Table
    const pool = await getDbPool();
    await syncUdfMaster(pool, department, title);

    // 4. Sync & Update User Master Record in MSSQL (dbo.Users)
    let userResult = await pool.request()
      .input('username', sql.NVarChar, cleanUser)
      .query(`SELECT UserID, Username, Email, DisplayName, Department, Title FROM dbo.Users WHERE Username = @username`);

    let user = userResult.recordset[0];

    if (!user) {
      // Auto-provision default user profile in MSSQL for ANY AD User
      const newUserRes = await pool.request()
        .input('username', sql.NVarChar, cleanUser)
        .input('email', sql.NVarChar, email)
        .input('displayName', sql.NVarChar, displayName)
        .input('department', sql.NVarChar, department)
        .input('title', sql.NVarChar, title)
        .query(`
          INSERT INTO dbo.Users (Username, Email, DisplayName, Department, Title, CreatedBy, UpdatedBy)
          OUTPUT INSERTED.UserID, INSERTED.Username, INSERTED.Email, INSERTED.DisplayName, INSERTED.Department, INSERTED.Title
          VALUES (@username, @email, @displayName, @department, @title, @username, @username)
        `);
      user = newUserRes.recordset[0];
    } else {
      // Update AD Attributes & LastLogin timestamp
      await pool.request()
        .input('id', sql.Int, user.UserID)
        .input('email', sql.NVarChar, email)
        .input('displayName', sql.NVarChar, displayName)
        .input('department', sql.NVarChar, department)
        .input('title', sql.NVarChar, title)
        .input('updatedBy', sql.NVarChar, cleanUser)
        .query(`
          UPDATE dbo.Users 
          SET Email = @email, DisplayName = @displayName, Department = @department, Title = @title, 
              LastLogin = GETDATE(), UpdatedDate = GETDATE(), UpdatedBy = @updatedBy
          WHERE UserID = @id
        `);
    }

    // 5. Fetch User Permissions (RBAC Matrix)
    const permResult = await pool.request()
      .input('userId', sql.Int, user.UserID)
      .query<{ PermissionCode: string }>(`
        SELECT DISTINCT p.PermissionCode
        FROM dbo.Permissions p
        JOIN dbo.GroupPermissions gp ON p.PermissionID = gp.PermissionID
        JOIN dbo.UserGroups ug ON gp.GroupID = ug.GroupID
        WHERE ug.UserID = @userId
      `);

    const permissions = permResult.recordset.map(p => p.PermissionCode);
    if (permissions.length === 0) {
      permissions.push('FOLDER_SHARE:CREATE');
    }

    // 6. Generate JWT Token
    const payload = {
      userId: user.UserID,
      username: user.Username,
      email,
      displayName,
      department,
      title,
      roles: ['NPT Domain User'],
      permissions,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

    // 7. Log Login Event in AuditLogs
    await pool.request()
      .input('userId', sql.Int, user.UserID)
      .input('action', sql.VarChar, 'LDAP_LOGIN_SUCCESS')
      .input('module', sql.VarChar, 'AUTH')
      .input('detail', sql.NVarChar, `User ${cleanUser} logged in successfully via LDAP. Dept: ${department}`)
      .input('ip', sql.VarChar, req.ip || '127.0.0.1')
      .query(`
        INSERT INTO dbo.AuditLogs (UserID, Action, Module, Detail, IPAddress, CreatedBy, UpdatedBy)
        VALUES (@userId, @action, @module, @detail, @ip, @userId, @userId)
      `);

    return res.json({
      message: 'Nippon Paint LDAP Authentication Successful',
      token,
      user: payload,
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error during LDAP authentication' });
  }
}
