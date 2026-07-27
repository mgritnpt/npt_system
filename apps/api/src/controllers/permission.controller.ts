import { Response } from 'express';
import { RequestWithUser } from '../middlewares/auth.middleware.js';
import { getDbPool } from '../config/database.js';
import sql from 'mssql';

// Fetch all Groups, Modules, and Permissions matrix
export async function getPermissionMatrixController(req: RequestWithUser, res: Response) {
  try {
    const pool = await getDbPool();

    // 1. Fetch Groups
    const groupsRes = await pool.request().query(`
      SELECT GroupID, GroupName, Description, IsActive FROM dbo.Groups ORDER BY GroupName
    `);

    // 2. Fetch Modules & Permissions
    const modulesRes = await pool.request().query(`
      SELECT m.ModuleID, m.ModuleCode, m.ModuleName, p.PermissionID, p.PermissionCode, p.PermissionName
      FROM dbo.Modules m
      LEFT JOIN dbo.Permissions p ON m.ModuleID = p.ModuleID
      WHERE m.IsActive = 1
      ORDER BY m.ModuleID, p.PermissionID
    `);

    // 3. Fetch GroupPermissions Mapping
    const groupPermsRes = await pool.request().query(`
      SELECT GroupID, PermissionID FROM dbo.GroupPermissions
    `);

    return res.json({
      groups: groupsRes.recordset,
      modulesWithPermissions: modulesRes.recordset,
      groupPermissions: groupPermsRes.recordset,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch permission matrix' });
  }
}

// Update Group Permission assignment
export async function updateGroupPermissionController(req: RequestWithUser, res: Response) {
  try {
    const { groupId, permissionId, granted } = req.body;
    const username = req.user?.username || 'admin';

    if (!groupId || !permissionId || granted === undefined) {
      return res.status(400).json({ error: 'groupId, permissionId, and granted flag are required' });
    }

    const pool = await getDbPool();

    if (granted) {
      // Grant permission
      await pool.request()
        .input('groupId', sql.Int, groupId)
        .input('permissionId', sql.Int, permissionId)
        .input('createdBy', sql.NVarChar, username)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM dbo.GroupPermissions WHERE GroupID = @groupId AND PermissionID = @permissionId)
          BEGIN
              INSERT INTO dbo.GroupPermissions (GroupID, PermissionID, CreatedBy, UpdatedBy)
              VALUES (@groupId, @permissionId, @createdBy, @createdBy);
          END
        `);
    } else {
      // Revoke permission
      await pool.request()
        .input('groupId', sql.Int, groupId)
        .input('permissionId', sql.Int, permissionId)
        .query(`
          DELETE FROM dbo.GroupPermissions WHERE GroupID = @groupId AND PermissionID = @permissionId;
        `);
    }

    return res.json({ message: 'Permission updated successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update group permission' });
  }
}
