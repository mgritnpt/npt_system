import { Response } from 'express';
import { RequestWithUser } from '../middlewares/auth.middleware.js';
import { getDbPool } from '../config/database.js';
import sql from 'mssql';

// Fetch all Groups & Departments with Manager & Delegate info
export async function getGroupsController(req: RequestWithUser, res: Response) {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT 
        g.GroupID,
        g.GroupCode,
        g.GroupName,
        g.GroupType,
        g.ParentGroupID,
        g.ManagerID,
        m.DisplayName AS ManagerName,
        m.Email AS ManagerEmail,
        g.DelegateID,
        d.DisplayName AS DelegateName,
        d.Email AS DelegateEmail,
        g.Description,
        g.IsActive,
        (SELECT COUNT(1) FROM dbo.UserGroups ug WHERE ug.GroupID = g.GroupID) AS MemberCount
      FROM dbo.Groups g
      LEFT JOIN dbo.Users m ON g.ManagerID = m.UserID
      LEFT JOIN dbo.Users d ON g.DelegateID = d.UserID
      ORDER BY g.GroupName ASC
    `);

    return res.json(result.recordset);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch department groups' });
  }
}

// Create or Edit Department Group
export async function saveGroupController(req: RequestWithUser, res: Response) {
  try {
    const { groupId, groupCode, groupName, parentGroupId, groupType, managerId, delegateId, description } = req.body;
    const currentUsername = req.user?.username || 'admin';

    if (!groupCode || !groupName) {
      return res.status(400).json({ error: 'GroupCode and GroupName are required' });
    }

    const pool = await getDbPool();

    if (groupId && groupId > 0) {
      // Update existing group
      await pool.request()
        .input('id', sql.Int, groupId)
        .input('code', sql.VarChar, groupCode)
        .input('name', sql.NVarChar, groupName)
        .input('parent', sql.Int, parentGroupId || null)
        .input('type', sql.VarChar, groupType || 'DEPARTMENT')
        .input('mgr', sql.Int, managerId || null)
        .input('del', sql.Int, delegateId || null)
        .input('desc', sql.NVarChar, description || '')
        .input('updatedBy', sql.NVarChar, currentUsername)
        .query(`
          UPDATE dbo.Groups
          SET GroupCode = @code, GroupName = @name, ParentGroupID = @parent, GroupType = @type,
              ManagerID = @mgr, DelegateID = @del, Description = @desc, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
          WHERE GroupID = @id
        `);
    } else {
      // Create new group
      await pool.request()
        .input('code', sql.VarChar, groupCode)
        .input('name', sql.NVarChar, groupName)
        .input('parent', sql.Int, parentGroupId || null)
        .input('type', sql.VarChar, groupType || 'DEPARTMENT')
        .input('mgr', sql.Int, managerId || null)
        .input('del', sql.Int, delegateId || null)
        .input('desc', sql.NVarChar, description || '')
        .input('createdBy', sql.NVarChar, currentUsername)
        .query(`
          INSERT INTO dbo.Groups (GroupCode, GroupName, ParentGroupID, GroupType, ManagerID, DelegateID, Description, CreatedBy, UpdatedBy)
          VALUES (@code, @name, @parent, @type, @mgr, @del, @desc, @createdBy, @createdBy)
        `);
    }

    return res.json({ message: 'Department Group saved successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to save department group' });
  }
}

// Fetch Group Members with Roles (USER, MANAGER, DELEGATE)
export async function getGroupMembersController(req: RequestWithUser, res: Response) {
  try {
    const groupId = parseInt(req.params.id, 10);
    const pool = await getDbPool();

    const result = await pool.request()
      .input('groupId', sql.Int, groupId)
      .query(`
        SELECT 
          ug.GroupID,
          ug.UserID,
          u.Username,
          u.DisplayName,
          u.Email,
          u.Department,
          u.Title,
          ISNULL(ug.GroupRole, 'USER') AS GroupRole,
          ISNULL(ug.IsPrimary, 1) AS IsPrimary
        FROM dbo.UserGroups ug
        JOIN dbo.Users u ON ug.UserID = u.UserID
        WHERE ug.GroupID = @groupId
        ORDER BY 
          CASE ug.GroupRole 
            WHEN 'MANAGER' THEN 1 
            WHEN 'DELEGATE' THEN 2 
            ELSE 3 
          END, u.DisplayName ASC
      `);

    return res.json(result.recordset);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch group members' });
  }
}

// Add or Update User Membership & Role in Group
export async function addGroupMemberController(req: RequestWithUser, res: Response) {
  try {
    const groupId = parseInt(req.params.id, 10);
    const { userId, groupRole, isPrimary } = req.body;
    const currentUsername = req.user?.username || 'admin';

    if (!groupId || !userId) {
      return res.status(400).json({ error: 'GroupID and UserID are required' });
    }

    const role = groupRole || 'USER';
    const pool = await getDbPool();

    // 1. Insert/Update into dbo.UserGroups
    await pool.request()
      .input('groupId', sql.Int, groupId)
      .input('userId', sql.Int, userId)
      .input('role', sql.VarChar, role)
      .input('isPrimary', sql.Bit, isPrimary !== false ? 1 : 0)
      .input('createdBy', sql.NVarChar, currentUsername)
      .query(`
        MERGE dbo.UserGroups AS target
        USING (SELECT @groupId AS GroupID, @userId AS UserID) AS source
        ON (target.GroupID = source.GroupID AND target.UserID = source.UserID)
        WHEN MATCHED THEN
          UPDATE SET GroupRole = @role, IsPrimary = @isPrimary
        WHEN NOT MATCHED THEN
          INSERT (GroupID, UserID, GroupRole, IsPrimary, CreatedBy)
          VALUES (@groupId, @userId, @role, @isPrimary, @createdBy);
      `);

    // 2. Update User's Department name in dbo.Users table to match GroupName
    const groupRes = await pool.request()
      .input('groupId', sql.Int, groupId)
      .query<{ GroupName: string }>(`SELECT GroupName FROM dbo.Groups WHERE GroupID = @groupId`);
    
    if (groupRes.recordset.length > 0) {
      const groupName = groupRes.recordset[0].GroupName;
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('dept', sql.NVarChar, groupName)
        .query(`UPDATE dbo.Users SET Department = @dept WHERE UserID = @userId`);
    }

    // 3. If assigned role is MANAGER or DELEGATE, update dbo.Groups ManagerID/DelegateID as well
    if (role === 'MANAGER') {
      await pool.request()
        .input('groupId', sql.Int, groupId)
        .input('userId', sql.Int, userId)
        .query(`UPDATE dbo.Groups SET ManagerID = @userId WHERE GroupID = @groupId`);
    } else if (role === 'DELEGATE') {
      await pool.request()
        .input('groupId', sql.Int, groupId)
        .input('userId', sql.Int, userId)
        .query(`UPDATE dbo.Groups SET DelegateID = @userId WHERE GroupID = @groupId`);
    }

    return res.json({ message: 'User added/updated in group with role ' + role });
  } catch (err: any) {
    console.error('Error adding group member:', err);
    return res.status(500).json({ error: 'Failed to add user to group' });
  }
}
